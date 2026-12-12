import { getSymbolSeries, instruments, type Position } from "./sample-market";

/** Sample positions until real portfolios exist. */
export type Holding = Position & {
  name: string;
  /** Today's gain on this position, counting shares bought today from what you paid. */
  dayChange?: number;
  /** What today's change is measured against: shares held since yesterday at the close, plus today's buys at their price. */
  dayBase?: number;
};

export const holding = (symbol: string, shares: number): Holding => ({
  symbol,
  shares,
  name: instruments[symbol]?.name ?? symbol,
});

/** Your own account starts with nothing; trades you make live in books.ts. */
export const individualHoldings: Holding[] = [];

/** Latest price and today's change for a sample holding. */
export function quote(h: Position & { dayChange?: number; dayBase?: number }) {
  const day = getSymbolSeries(h.symbol, "1D");
  const price = day[day.length - 1].v;
  const prevClose = day[0].v;
  return {
    price,
    value: price * h.shares,
    dayChange: h.dayChange ?? (price - prevClose) * h.shares,
    dayPct: h.dayChange != null ? (h.dayBase ? (h.dayChange / Math.abs(h.dayBase)) * 100 : 0) : ((price - prevClose) / prevClose) * 100,
    spark: day.filter((_, i) => i % 3 === 0).map((p) => p.v),
  };
}
