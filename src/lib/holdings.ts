import { getBaseline, getSeries } from "./sample-market";

/** Sample positions until real portfolios exist. */
export type Holding = { symbol: string; name: string; shares: number };

export const individualHoldings: Holding[] = [
  { symbol: "SPY", name: "SPDR S&P 500 ETF Trust", shares: 1 },
];

export const clubHoldings: Holding[] = [
  { symbol: "SPY", name: "SPDR S&P 500 ETF Trust", shares: 1 },
];

/** Latest price and today's change for a sample holding (all SPY for now). */
export function quote(h: Holding) {
  const day = getSeries("1D");
  const price = day[day.length - 1].v;
  const prevClose = getBaseline("1D");
  return {
    price,
    value: price * h.shares,
    dayChange: (price - prevClose) * h.shares,
    dayPct: ((price - prevClose) / prevClose) * 100,
    spark: day.filter((_, i) => i % 3 === 0).map((p) => p.v),
  };
}
