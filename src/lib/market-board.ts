import { sectors, type Sector } from "./catalog";
import { getSymbolSeries, liveQuotes, pricesAsOf } from "./sample-market";

import marketCaps from "./market-caps.json";

/** marketCap: company value in millions of dollars, when known (for sorting). */
export type BoardRow = { symbol: string; name: string; price: number; changePct: number; spark: number[]; marketCap?: number };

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

/** Lists across every company on the search page, each with the sort it opens on. */
export const lists = [
  { slug: "top-movers", name: "Top movers", sort: "movers", blurb: "Biggest moves today, up or down" },
  { slug: "gainers", name: "Top gainers", sort: "gainers", blurb: "Up the most today" },
  { slug: "losers", name: "Top losers", sort: "losers", blurb: "Down the most today" },
  { slug: "largest", name: "Largest companies", sort: "largest", blurb: "By company value" },
] as const;
export type ListSlug = (typeof lists)[number]["slug"];

/** Every company in the catalog (funds left out), once each. */
function companyRows() {
  const seen = new Set<string>();
  return sectors
    .filter((s) => s.slug !== "funds")
    .flatMap((s) => s.stocks)
    .filter((st) => !seen.has(st.symbol) && seen.add(st.symbol))
    .map((st) => boardRow(st.symbol, st.name));
}

/** The top 25 for a list, in its own order. */
export function listRows(slug: ListSlug) {
  const rows = companyRows();
  const by: Record<ListSlug, (a: BoardRow, b: BoardRow) => number> = {
    "top-movers": (a, b) => Math.abs(b.changePct) - Math.abs(a.changePct),
    gainers: (a, b) => b.changePct - a.changePct,
    losers: (a, b) => a.changePct - b.changePct,
    largest: (a, b) => (b.marketCap ?? 0) - (a.marketCap ?? 0),
  };
  return rows.sort(by[slug]).slice(0, 25);
}

export { sectors, pricesAsOf };
