import { cacheLife } from "next/cache";
import type { NewsItem } from "./sample-news";
import { tagStory } from "./news-tags";
import { inSnapshot, liveQuotes } from "./sample-market";
import { findInCatalog } from "./catalog";

/**
 * Live market data from Finnhub, called only on the server so the key never
 * reaches the browser. Set FINNHUB_API_KEY in .env.local. Every function
 * returns null when there is no key or the request fails, and callers fall
 * back to sample data.
 *
 * The app reaches this file only through ./market-data, so moving to another
 * provider (e.g. Tiingo) means writing the same functions there.
 */
const BASE = process.env.FINNHUB_BASE_URL ?? "https://finnhub.io/api/v1";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Free keys allow 60 calls a minute. Calls past 50 in the last minute wait
 * for a slot (up to 6 seconds) and otherwise give up, so a burst (a long
 * search list, many logos) never locks the key out.
 */
const PER_MINUTE = 50;
const recent: number[] = [];
async function slot() {
  for (let waited = 0; ; waited += 500) {
    const now = Date.now();
    while (recent.length && recent[0] < now - 60_000) recent.shift();
    if (recent.length < PER_MINUTE) {
      recent.push(now);
      return true;
    }
    if (waited >= 6000) return false;
    await sleep(500);
  }
}

async function get<T>(path: string, params: Record<string, string>, attempt = 0): Promise<T | null> {
  const key = process.env.FINNHUB_API_KEY;
  // FINNHUB_PROXY_AUTH=1: a network proxy adds the key header (cloud builds).
  if (!key && process.env.FINNHUB_PROXY_AUTH !== "1") return null;
  if (!(await slot())) return null;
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

const escRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * True when a story names a ticker the tagger doesn't know (anything outside
 * the app's lists): as $SOFI, (SOFI), NASDAQ: SOFI, SOFI on its own (3+
 * letters), or the company's name without "Inc." and the like.
 */
function namesTicker(text: string, symbol: string, name?: string) {
  const sym = escRe(symbol);
  if (new RegExp(`\\$${sym}\\b|\\(${sym}\\)|:\\s*${sym}\\b`).test(text)) return true;
  if (symbol.length >= 3 && new RegExp(`(?<![\\w$&.-])${sym}(?![\\w&-])`).test(text)) return true;
  const short = name
    ?.replace(/,?\s+(Inc\.?|Corp\.?|Corporation|Company|Co\.?|Holdings|Group|plc|Ltd\.?|N\.?V\.?|S\.?A\.?|Class [A-C])$/i, "")
    .replace(/,?\s+(Inc\.?|Corp\.?|Holdings|Technologies)$/i, "")
    .trim();
  return !!short && short.length >= 4 && new RegExp(`(?<![\\w&-])${escRe(short)}(?![\\w&-])`, "i").test(text);
}

/** A story tagged only with the stocks it names; `about` goes first when named. */
const toNews = (n: RawNews, about?: string, aboutName?: string): NewsItem => {
  let symbols = tagStory(n.headline, n.summary);
  if (about && !symbols.includes(about) && namesTicker(`${n.headline} ${n.summary ?? ""}`, about, aboutName))
    symbols = [about, ...symbols].slice(0, 2);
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
  const [raw, profile] = await Promise.all([
    get<RawNews[]>("/company-news", { symbol, from: ymd(from), to: ymd(to) }),
    liveProfile(symbol),
  ]);
  if (!Array.isArray(raw) || !raw.length) return null;
  // Only stories that actually name the stock (Finnhub's list includes many that don't).
  const items = raw
    .filter((n) => n.headline)
    .map((n) => toNews(n, symbol, profile?.name))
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

/** The price saved at build time (scripts/fetch-quotes.mjs), if any. */
function snapshotQuote(symbol: string): Quote | null {
  const snap = inSnapshot(symbol) ? liveQuotes[symbol] : undefined;
  if (!snap) return null;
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
}

/**
 * Latest price for any ticker, at most a minute old. Falls back to the price
 * saved at build time when Finnhub can't be reached.
 */
export async function liveQuote(symbol: string): Promise<Quote | null> {
  return (await fetchQuote(symbol)) ?? snapshotQuote(symbol);
}

/** Latest prices for several tickers (one call each, cached a minute). */
export async function liveQuotesFor(symbols: string[]): Promise<Record<string, Quote>> {
  const got = await Promise.all(symbols.map((s) => liveQuote(s)));
  const out: Record<string, Quote> = {};
  symbols.forEach((s, i) => {
    if (got[i]) out[s] = got[i]!;
  });
  return out;
}

async function fetchQuote(symbol: string): Promise<Quote | null> {
  "use cache";
  cacheLife("minutes");
  const q = await get<{ c: number; d: number; dp: number; o: number; h: number; l: number; pc: number; t: number }>("/quote", { symbol });
  if (!q || !q.c) return null;
  return { at: q.t ? q.t * 1000 : Date.now(), price: q.c, change: q.d, changePct: q.dp, open: q.o, high: q.h, low: q.l, prevClose: q.pc };
}

export type Profile = { name: string; industry?: string; marketCap?: number; exchange?: string; weburl?: string; logo?: string };

/** Company facts (name, industry, size, logo). Funds mostly have none. */
export async function liveProfile(symbol: string): Promise<Profile | null> {
  "use cache";
  cacheLife("days");
  const p = await get<{ name?: string; finnhubIndustry?: string; marketCapitalization?: number; exchange?: string; weburl?: string; logo?: string }>(
    "/stock/profile2",
    { symbol },
  );
  if (!p?.name) return null;
  return {
    name: p.name,
    industry: p.finnhubIndustry || undefined,
    marketCap: p.marketCapitalization ? p.marketCapitalization * 1e6 : undefined,
    exchange: p.exchange,
    weburl: p.weburl,
    logo: p.logo || undefined,
  };
}

export type Metrics = {
  high52?: number;
  low52?: number;
  pe?: number;
  beta?: number;
  /** Percent. */
  divYield?: number;
  /** Shares a day, last 10 days. */
  avgVolume?: number;
  marketCap?: number;
};

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);

/** Standard stats (52-week range, P/E, beta, dividend, volume). */
export async function liveMetrics(symbol: string): Promise<Metrics | null> {
  "use cache";
  cacheLife("hours");
  const r = await get<{ metric?: Record<string, unknown> }>("/stock/metric", { symbol, metric: "all" });
  const m = r?.metric;
  if (!m || !Object.keys(m).length) return null;
  const vol = num(m["10DayAverageTradingVolume"]) ?? num(m["3MonthAverageTradingVolume"]);
  const cap = num(m.marketCapitalization);
  return {
    high52: num(m["52WeekHigh"]),
    low52: num(m["52WeekLow"]),
    pe: num(m.peTTM) ?? num(m.peBasicExclExtraTTM),
    beta: num(m.beta),
    divYield: num(m.currentDividendYieldTTM) ?? num(m.dividendYieldIndicatedAnnual),
    avgVolume: vol != null ? vol * 1e6 : undefined,
    marketCap: cap ? cap * 1e6 : undefined,
  };
}

export type SearchHit = { symbol: string; name: string };

/** Every US stock and fund, as [ticker, name, is a fund]: one call, kept a day. */
type Listing = [string, string, boolean];
const listedTypes = new Set(["Common Stock", "ETP", "ADR", "REIT"]);

/** The full US list (about 11,000 tickers), or null while Finnhub can't be reached. */
async function usListing(): Promise<Listing[] | null> {
  "use cache";
  const raw = await get<{ symbol: string; description: string; type: string; mic: string }[]>("/stock/symbol", { exchange: "US" });
  if (!Array.isArray(raw) || !raw.length) {
    // Try again soon, not tomorrow.
    cacheLife("minutes");
    return null;
  }
  cacheLife("days");
  // Exchange-listed only (NYSE, Nasdaq, Cboe and the like), not
  // over-the-counter shares, which trade thinly and are easy to push around.
  return raw
    .filter((x) => listedTypes.has(x.type) && x.mic !== "OOTC" && /^[A-Z]{1,5}$/.test(x.symbol))
    .map((x): Listing => [x.symbol, x.description, x.type === "ETP"]);
}

/** "COCA-COLA CO/THE" -> "Coca-Cola Co" (the list is in capitals, with share-class tails). */
const titleCase = (name: string) => {
  let s = name;
  for (let i = 0; i < 2; i++) s = s.replace(/\s*[-/]\s*(THE|CLASS [A-Z]|CL [A-Z]|[A-Z]|UNSP ADR|SPON ADR|SP ADR|ADR|REG)$/, "");
  return /[a-z]/.test(s)
    ? s
    : s
        .toLowerCase()
        .replace(/(^|[\s\-/(&.])([a-z])/g, (_, p: string, c: string) => p + c.toUpperCase())
        .replace(/\b(Etf|Adr|Reit|Spdr|Usd|Us|Ii|Iii|Ai|Nv|Sa|Ag|Se|Plc)\b/g, (w) => w.toUpperCase());
};

/**
 * Ticker or company name lookup across every US stock and fund: exact ticker
 * first, then tickers starting with the text, then names with a word
 * starting with it. Uses Finnhub's search when the list isn't loaded.
 */
export async function liveSearch(q: string): Promise<SearchHit[] | null> {
  const rows = await usListing();
  if (!rows) return finnhubSearch(q);
  const up = q.toUpperCase().trim();
  const words = up.split(/\s+/).filter(Boolean);
  const exact: Listing[] = [];
  const prefix: Listing[] = [];
  const named: Listing[] = [];
  for (const r of rows) {
    if (r[0] === up) exact.push(r);
    else if (r[0].startsWith(up)) prefix.push(r);
    else if (words.every((w) => r[1].startsWith(w) || r[1].includes(` ${w}`))) named.push(r);
  }
  // Stocks in the app's own lists first, then shorter tickers and names:
  // they're usually the well-known ones.
  const inApp = (r: Listing) => (findInCatalog(r[0]) ? 0 : 1);
  prefix.sort((a, b) => inApp(a) - inApp(b) || a[0].length - b[0].length || a[0].localeCompare(b[0]));
  named.sort((a, b) => inApp(a) - inApp(b) || a[1].length - b[1].length);
  return [...exact, ...prefix, ...named].slice(0, 12).map(([symbol, name]) => ({ symbol, name: findInCatalog(symbol)?.name ?? titleCase(name) }));
}

/** A ticker's name and whether it's a fund, from the full list. */
export async function listed(symbol: string): Promise<{ name: string; fund: boolean } | null> {
  "use cache";
  cacheLife("days");
  const rows = await usListing();
  const r = rows?.find((x) => x[0] === symbol);
  return r ? { name: findInCatalog(symbol)?.name ?? titleCase(r[1]), fund: r[2] } : null;
}

async function finnhubSearch(q: string): Promise<SearchHit[] | null> {
  "use cache";
  cacheLife("hours");
  const r = await get<{ result?: { symbol: string; description: string; type: string }[] }>("/search", { q, exchange: "US" });
  if (!r?.result) return null;
  return r.result
    .filter((x) => !x.symbol.includes(".") && (x.type === "Common Stock" || x.type === "ETP"))
    .slice(0, 12)
    .map((x) => ({ symbol: x.symbol, name: x.description }));
}
