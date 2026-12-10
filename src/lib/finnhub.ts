import { cacheLife } from "next/cache";
import type { NewsItem } from "./sample-news";

/**
 * Live market data from Finnhub, called only on the server so the key never
 * reaches the browser. Set FINNHUB_API_KEY in .env.local. Every function
 * returns null when there is no key or the request fails, and callers fall
 * back to sample data.
 */
const BASE = process.env.FINNHUB_BASE_URL ?? "https://finnhub.io/api/v1";

async function get<T>(path: string, params: Record<string, string>): Promise<T | null> {
  const key = process.env.FINNHUB_API_KEY;
  // FINNHUB_PROXY_AUTH=1: a network proxy adds the key header (cloud builds).
  if (!key && process.env.FINNHUB_PROXY_AUTH !== "1") return null;
  try {
    const qs = new URLSearchParams(params);
    const res = await fetch(`${BASE}${path}?${qs}`, {
      headers: key ? { "X-Finnhub-Token": key } : {},
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

type RawNews = { id: number; headline: string; source: string; datetime: number; url: string; related?: string; summary?: string };

const toNews = (n: RawNews, symbol?: string): NewsItem => ({
  id: `fh-${n.id}`,
  symbol: symbol ?? (n.related?.split(",")[0] || undefined),
  headline: n.headline,
  source: n.source,
  at: n.datetime * 1000,
  summary: n.summary || undefined,
  url: n.url,
});

export type LiveNews = { items: NewsItem[]; at: number };

/** "Updated 6:21 PM ET" for a fetch time. */
export const updatedLabel = (at: number) =>
  `Updated ${new Date(at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/New_York" })} ET`;

/** Top market headlines. */
export async function liveMarketNews(limit = 6): Promise<LiveNews | null> {
  "use cache";
  cacheLife("minutes");
  const raw = await get<RawNews[]>("/news", { category: "general" });
  if (!Array.isArray(raw) || !raw.length) return null;
  return { items: raw.filter((n) => n.headline).slice(0, limit).map((n) => toNews(n)), at: Date.now() };
}

const ymd = (d: Date) => d.toISOString().slice(0, 10);

/** Recent headlines about one company or fund (last 7 days). */
export async function liveCompanyNews(symbol: string, limit = 5): Promise<LiveNews | null> {
  "use cache";
  cacheLife("minutes");
  const to = new Date();
  const from = new Date(to.getTime() - 7 * 86400000);
  const raw = await get<RawNews[]>("/company-news", { symbol, from: ymd(from), to: ymd(to) });
  if (!Array.isArray(raw) || !raw.length) return null;
  return { items: raw.filter((n) => n.headline).slice(0, limit).map((n) => toNews(n, symbol)), at: to.getTime() };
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

/** Latest price for a symbol. */
export async function liveQuote(symbol: string): Promise<Quote | null> {
  "use cache";
  cacheLife("minutes");
  const q = await get<{ c: number; d: number; dp: number; o: number; h: number; l: number; pc: number }>("/quote", { symbol });
  if (!q || !q.c) return null;
  return { at: Date.now(), price: q.c, change: q.d, changePct: q.dp, open: q.o, high: q.h, low: q.l, prevClose: q.pc };
}
