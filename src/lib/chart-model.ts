import { getAccountSeries, getPortfolioSeries, type Account, type Position, type Timeframe } from "./sample-market";

/**
 * Everything the price chart draws, as plain values. Shared by the React
 * component and the standalone mockup so both draw the same chart.
 */
export const CHART_W = 1000;
export const CHART_H = 300;

export const rangeLabel: Record<Timeframe, string> = {
  "1D": "Today",
  "1W": "Past week",
  "1M": "Past month",
  "3M": "Past 3 months",
  YTD: "Year to date",
  "1Y": "Past year",
  "5Y": "Past 5 years",
};

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function formatTime(t: number, tf: Timeframe) {
  const opts: Intl.DateTimeFormatOptions =
    tf === "1D"
      ? { hour: "numeric", minute: "2-digit" }
      : tf === "1W"
        ? { weekday: "short", hour: "numeric", minute: "2-digit" }
        : { month: "short", day: "numeric", year: "numeric" };
  return new Date(t).toLocaleString("en-US", { ...opts, timeZone: "America/New_York" });
}

/** Money deposited between the first point and point i: not a gain. */
function added(series: { f?: number }[], i: number) {
  return (series[i].f ?? 0) - (series[0].f ?? 0);
}

export type ChartModel = ReturnType<typeof buildChart>;

/** Value of a set of positions over a timeframe, or of an account (cash plus
 *  what it held at each point). The first point is the baseline: the previous
 *  close for 1D, the start of the range otherwise. */
export function buildChart(
  tf: Timeframe,
  positions: Position[] = [{ symbol: "SPY", shares: 1 }],
  account?: Account,
) {
  // Money put in or taken out (the code, buy-ins, payouts) isn't a gain, so
  // it moves the starting amount instead of showing as a jump: every point is
  // shown as if today's money had been there all along.
  const raw = account ? getAccountSeries(account, tf) : getPortfolioSeries(positions, tf);
  const nowAdded = raw[raw.length - 1].f ?? 0;
  const series = account ? raw.map((p) => ({ t: p.t, v: p.v - (p.f ?? 0) + nowAdded, f: nowAdded })) : raw;
  const baseline = series[0].v;
  const vals = series.map((p) => p.v);
  let min = Math.min(...vals, tf === "1D" ? baseline : Infinity);
  let max = Math.max(...vals, tf === "1D" ? baseline : -Infinity);
  // A few cents (or rounding) never fill the whole height: the range is at
  // least 0.2% of the value, centered.
  const floor = Math.abs(max) * 0.002;
  if (max - min < floor) {
    const mid = (max + min) / 2;
    min = mid - floor / 2;
    max = mid + floor / 2;
  }
  const pad = (max - min) * 0.08 || 1;
  min -= pad;
  max += pad;
  const yOf = (v: number) => (1 - (v - min) / (max - min)) * CHART_H;
  const xOf = (i: number) => (i / (series.length - 1)) * CHART_W;

  const line = series
    .map((p, i) => `${i ? "L" : "M"}${xOf(i).toFixed(1)},${yOf(p.v).toFixed(1)}`)
    .join("");
  const end = series[series.length - 1];
  const up = end.v - added(series, series.length - 1) >= baseline;

  return {
    tf,
    series,
    baseline,
    line,
    area: `${line}L${CHART_W},${CHART_H}L0,${CHART_H}Z`,
    baselineY: tf === "1D" ? yOf(baseline) : null,
    up,
    stroke: up ? "var(--gain)" : "var(--loss)",
    fill: up ? "var(--gain)" : "var(--loss)",
    yPct: (v: number) => (yOf(v) / CHART_H) * 100,
  };
}

/** The headline numbers for the latest point, or for the scrubbed one.
 *  `time` is shown in a small label that rides above the cursor. */
export function readout(m: ChartModel, hover: number | null) {
  const i = hover ?? m.series.length - 1;
  const p = m.series[i];
  // Gains leave out deposits; the % is against what was there plus what was added.
  const flow = added(m.series, i);
  const change = p.v - m.baseline - flow;
  const base = m.baseline + flow;
  const up = change >= 0;
  const sign = up ? "+" : "−";
  return {
    index: i,
    price: usd.format(p.v),
    change: `${sign}${usd.format(Math.abs(change))}`,
    pct: `${sign}${(base > 0 ? Math.abs((change / base) * 100) : 0).toFixed(2)}%`,
    up,
    label: rangeLabel[m.tf],
    time: formatTime(p.t, m.tf),
    xPct: (i / (m.series.length - 1)) * 100,
    yPct: m.yPct(p.v),
  };
}
