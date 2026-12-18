import { cacheLife } from "next/cache";
import type { NewsItem } from "./sample-news";
import { tagStory } from "./news-tags";
import { inSnapshot, liveQuotes } from "./sample-market";

/**
 * Live market data from Finnhub, called only on the server so the key never
 * reaches the browser. Set FINNHUB_API_KEY in .env.local. Every function
 * returns null when there is no key or the request fails, and callers fall
 * back to sample data.
 */
const BASE = process.env.FINNHUB_BASE_URL ?? "https://finnhub.io/api/v1";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function get<T>(path: string, params: Record<string, string>, attempt = 0): Promise<T | null> {
  const key = process.env.FINNHUB_API_KEY;
  // FINNHUB_PROXY_AUTH=1: a network proxy adds the key header (cloud builds).
  if (!key && process.env.FINNHUB_PROXY_AUTH !== "1") return null;
  try {
    const qs = new URLSearchParams(params);
    const res = await fetch(`${BASE}${path}?${qs}`, {
      headers: key ? { "X-Finnhub-Token": key } : {},
      signal: AbortSignal.timeout(8000),
    });
    // Free keys allow 60 calls a minute; wait and retry when over.
    if (res.status === 429 && attempt < 5) {
      await sleep(3000 * (attempt + 1));
      return get<T>(path, params, attempt + 1);
    }
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

type RawNews = { id: number; headline: string; source: string; datetime: number; url: string; related?: string; summary?: string };

/** A story tagged only with the stocks it names; `about` goes first when named. */
const toNews = (n: RawNews, about?: string): NewsItem => {
  let symbols = tagStory(n.headline, n.summary);
  if (about && symbols.includes(about)) symbols = [about, ...symbols.filter((x) => x !== about)];
  return {
    id: `fh-${n.id}`,
    symbol: symbols[0],
    symbols,
    headline: n.headline,
    source: n.source,
    at: n.datetime * 1000,
    summary: n.summary || undefined,
    url: n.url,
  };
};

export type LiveNews = { items: NewsItem[]; at: number };

/** "Updated 6:21 PM ET" for a fetch time. */
export const updatedLabel = (at: number) =>
  `Updated ${new Date(at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/New_York" })} ET`;

const marketWords =
  /\b(stocks?|shares|markets?|Wall Street|investors?|Fed|Federal Reserve|rates?|inflation|CPI|Treasur(y|ies)|bonds?|yields?|oil|earnings|IPO|economy|GDP|jobs report|tariffs?|bitcoin|crypto|dollar|futures)\b/i;

/** Top market headlines (stories about markets or a stock). */
export async function liveMarketNews(limit = 8): Promise<LiveNews | null> {
  "use cache";
  cacheLife("minutes");
  const raw = await get<RawNews[]>("/news", { category: "general" });
  if (!Array.isArray(raw) || !raw.length) return null;
  // General news includes world stories; keep the ones about markets or a stock.
  const items = raw
    .filter((n) => n.headline)
    .map((n) => toNews(n))
    .filter((n) => n.symbols?.length || marketWords.test(`${n.headline} ${n.summary ?? ""}`))
    .slice(0, limit);
  return { items, at: Date.now() };
}

const ymd = (d: Date) => d.toISOString().slice(0, 10);

/** Recent headlines about one company or fund (last 7 days). */
export async function liveCompanyNews(symbol: string, limit = 5): Promise<LiveNews | null> {
  const all = await companyNews(symbol);
  return all && { items: all.items.slice(0, limit), at: all.at };
}

/**
 * Every recent story naming the stock, cached once per symbol, so every list
 * (stock page, Home, story pages) slices the same snapshot and a headline
 * shown anywhere can always be opened.
 */
async function companyNews(symbol: string): Promise<LiveNews | null> {
  "use cache";
  cacheLife("minutes");
  const to = new Date();
  const from = new Date(to.getTime() - 7 * 86400000);
  const raw = await get<RawNews[]>("/company-news", { symbol, from: ymd(from), to: ymd(to) });
  if (!Array.isArray(raw) || !raw.length) return null;
  // Only stories that actually name the stock (Finnhub's list includes many that don't).
  const items = raw
    .filter((n) => n.headline)
    .map((n) => toNews(n, symbol))
    .filter((n) => n.symbols?.includes(symbol));
  return { items, at: to.getTime() };
}

/** Headlines about the given stocks, newest first; market news if none. */
export async function liveNewsFor(symbols: string[], limit = 6): Promise<LiveNews | null> {
  const all = await Promise.all(symbols.map((s) => liveCompanyNews(s, 4)));
  const seen = new Set<string>();
  const items = all
    .flatMap((r) => r?.items ?? [])
    .sort((a, b) => (b.at ?? 0) - (a.at ?? 0))
    .filter((n) => !seen.has(n.headline) && seen.add(n.headline))
    .slice(0, limit);
  if (items.length) return { items, at: Math.max(...all.map((r) => r?.at ?? 0)) };
  return liveMarketNews(limit);
}

export type Quote = { at: number; price: number; change: number; changePct: number; open: number; high: number; low: number; prevClose: number };

/**
 * Latest price for a symbol. Stocks in the catalog use the saved snapshot
 * (the same prices the charts use); any other ticker is fetched.
 */
export async function liveQuote(symbol: string): Promise<Quote | null> {
  const snap = inSnapshot(symbol) ? liveQuotes[symbol] : undefined;
  if (snap)
    return {
      at: snap.t,
      price: snap.price,
      change: snap.price - snap.prevClose,
      changePct: ((snap.price - snap.prevClose) / snap.prevClose) * 100,
      open: snap.open,
      high: snap.high,
      low: snap.low,
      prevClose: snap.prevClose,
    };
  return fetchQuote(symbol);
}

async function fetchQuote(symbol: string): Promise<Quote | null> {
  "use cache";
  cacheLife("minutes");
  const q = await get<{ c: number; d: number; dp: number; o: number; h: number; l: number; pc: number; t: number }>("/quote", { symbol });
  if (!q || !q.c) return null;
  return { at: q.t ? q.t * 1000 : Date.now(), price: q.c, change: q.d, changePct: q.dp, open: q.o, high: q.h, low: q.l, prevClose: q.pc };
}

export type Profile = { name: string; industry?: string; marketCap?: number; exchange?: string; weburl?: string };

/** Company facts for a ticker outside the sample set. */
export async function liveProfile(symbol: string): Promise<Profile | null> {
  "use cache";
  cacheLife("hours");
  const p = await get<{ name?: string; finnhubIndustry?: string; marketCapitalization?: number; exchange?: string; weburl?: string }>(
    "/stock/profile2",
    { symbol },
  );
  if (!p?.name) return null;
  return { name: p.name, industry: p.finnhubIndustry, marketCap: p.marketCapitalization ? p.marketCapitalization * 1e6 : undefined, exchange: p.exchange, weburl: p.weburl };
}

export type SearchHit = { symbol: string; name: string };

/** Ticker or company name lookup (US stocks and funds). */
export async function liveSearch(q: string): Promise<SearchHit[] | null> {
  "use cache";
  cacheLife("hours");
  const r = await get<{ result?: { symbol: string; description: string; type: string }[] }>("/search", { q, exchange: "US" });
  if (!r?.result) return null;
  return r.result
    .filter((x) => !x.symbol.includes(".") && (x.type === "Common Stock" || x.type === "ETP"))
    .slice(0, 12)
    .map((x) => ({ symbol: x.symbol, name: x.description }));
}
