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

export { sectors, pricesAsOf };
