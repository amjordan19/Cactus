import { sectors, type Sector } from "./catalog";
import { getSymbolSeries, liveQuotes, pricesAsOf } from "./sample-market";

import marketCaps from "./market-caps.json";
import companyInfo from "./company-info.json";
import { feed } from "./sample-feed";

/** marketCap: company value in millions of dollars, when known (for sorting). */
export type BoardRow = { symbol: string; name: string; price: number; changePct: number; spark: number[]; marketCap?: number; note?: string };

/** Price, today's change and a small 1D line for one stock. */
export function boardRow(symbol: string, name: string): BoardRow {
  const d = getSymbolSeries(symbol, "1D");
  const q = liveQuotes[symbol];
  const price = q?.price ?? d[d.length - 1].v;
  const prev = q?.prevClose ?? d[0].v;
  return {
    symbol,
    name,
    price,
    changePct: ((price - prev) / prev) * 100,
    spark: d.filter((_, i) => i % 3 === 0).map((p) => p.v),
    marketCap: (marketCaps as Record<string, number>)[symbol],
  };
}

export function sectorRows(s: Sector) {
  return s.stocks.map((st) => boardRow(st.symbol, st.name));
}

/** Average move of a sector's stocks today. */
export function sectorChange(s: Sector) {
  const rows = sectorRows(s);
  return rows.reduce((a, r) => a + r.changePct, 0) / rows.length;
}

/** A sector's biggest companies by value (funds keep their catalog order). */
export function sectorLeaders(s: Sector, n = 3) {
  const cap = (sym: string) => (marketCaps as Record<string, number>)[sym] ?? 0;
  return [...s.stocks].sort((a, b) => cap(b.symbol) - cap(a.symbol)).slice(0, n).map((st) => st.symbol);
}

/** Lists across every company on the search page, each with the sort it opens on. */
export const lists = [
  { slug: "top-movers", name: "Top movers", sort: "movers", blurb: "Biggest moves today, up or down" },
  { slug: "popular", name: "Popular on Cactus", sort: "list", blurb: "Most talked about in posts" },
  { slug: "largest", name: "Largest companies", sort: "largest", blurb: "By company value" },
  { slug: "dividends", name: "Dividend payers", sort: "list", blurb: "Highest yearly dividend, as a share of price" },
  { slug: "highs", name: "Near 52-week highs", sort: "list", blurb: "Within 5% of their best price this year" },
  { slug: "under-50", name: "Under $50", sort: "price", blurb: "Lower share prices, easy to start with" },
] as const;
export type ListSlug = (typeof lists)[number]["slug"];

const facts = companyInfo as Record<string, { high52?: number; divYield?: number }>;

/** Every company in the catalog (funds left out), once each. */
function companyRows() {
  const seen = new Set<string>();
  return sectors
    .filter((s) => s.slug !== "funds")
    .flatMap((s) => s.stocks)
    .filter((st) => !seen.has(st.symbol) && seen.add(st.symbol))
    .map((st) => boardRow(st.symbol, st.name));
}

/** How often each ticker is tagged in Social posts. */
function mentions() {
  const n = new Map<string, number>();
  for (const p of feed) for (const m of p.text.match(/\$[A-Z]{1,5}\b/g) ?? []) n.set(m.slice(1), (n.get(m.slice(1)) ?? 0) + 1);
  return n;
}

/** The stocks in a list (up to 25), in the list's own order, with a short note where it helps. */
export function listRows(slug: ListSlug): BoardRow[] {
  const rows = companyRows();
  const pct = (x: number) => `${x.toFixed(x < 10 ? 1 : 0)}%`;
  switch (slug) {
    case "top-movers":
      return rows.sort((a, b) => Math.abs(b.changePct) - Math.abs(a.changePct)).slice(0, 25);
    case "largest":
      return rows.sort((a, b) => (b.marketCap ?? 0) - (a.marketCap ?? 0)).slice(0, 25);
    case "popular": {
      const n = mentions();
      return rows
        .filter((r) => n.has(r.symbol))
        .sort((a, b) => n.get(b.symbol)! - n.get(a.symbol)!)
        .map((r) => ({ ...r, note: `${n.get(r.symbol)} ${n.get(r.symbol) === 1 ? "post" : "posts"}` }));
    }
    case "dividends":
      return rows
        .filter((r) => (facts[r.symbol]?.divYield ?? 0) >= 2)
        .sort((a, b) => facts[b.symbol].divYield! - facts[a.symbol].divYield!)
        .slice(0, 25)
        .map((r) => ({ ...r, note: `${pct(facts[r.symbol].divYield!)} yield` }));
    case "highs":
      return rows
        .filter((r) => facts[r.symbol]?.high52 && r.price >= facts[r.symbol].high52! * 0.95)
        .sort((a, b) => b.price / facts[b.symbol].high52! - a.price / facts[a.symbol].high52!)
        .slice(0, 25)
        .map((r) => {
          const off = (1 - r.price / facts[r.symbol].high52!) * 100;
          return { ...r, note: off <= 0.05 ? "At its high" : `${pct(off)} off high` };
        });
    case "under-50":
      return rows.filter((r) => r.price < 50).sort((a, b) => a.price - b.price).slice(0, 25);
  }
}

export { sectors, pricesAsOf };
