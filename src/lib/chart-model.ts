import { getBaseline, getSeries, type Timeframe } from "./sample-market";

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
const usd0 = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export function formatTime(t: number, tf: Timeframe, short = false) {
  const opts: Intl.DateTimeFormatOptions =
    tf === "1D"
      ? { hour: "numeric", minute: "2-digit" }
      : tf === "1W"
        ? short
          ? { weekday: "short" }
          : { weekday: "short", hour: "numeric", minute: "2-digit" }
        : tf === "5Y" || (short && tf === "1Y")
          ? { month: "short", year: "numeric" }
          : { month: "short", day: "numeric", ...(short ? {} : { year: "numeric" }) };
  return new Date(t).toLocaleString("en-US", { ...opts, timeZone: "America/New_York" });
}

export type ChartModel = ReturnType<typeof buildChart>;

export function buildChart(tf: Timeframe) {
  const series = getSeries(tf);
  const baseline = getBaseline(tf);
  const vals = series.map((p) => p.v);
  let min = Math.min(...vals, tf === "1D" ? baseline : Infinity);
  let max = Math.max(...vals, tf === "1D" ? baseline : -Infinity);
  const pad = (max - min) * 0.08 || 1;
  min -= pad;
  max += pad;
  const yOf = (v: number) => (1 - (v - min) / (max - min)) * CHART_H;
  const xOf = (i: number) => (i / (series.length - 1)) * CHART_W;

  const line = series
    .map((p, i) => `${i ? "L" : "M"}${xOf(i).toFixed(1)},${yOf(p.v).toFixed(1)}`)
    .join("");
  const up = series[series.length - 1].v >= baseline;

  const ticks = [0.15, 0.5, 0.85].map((f) => {
    const v = max - f * (max - min);
    return { top: f * 100, label: usd0.format(v) };
  });

  return {
    tf,
    series,
    baseline,
    line,
    area: `${line}L${CHART_W},${CHART_H}L0,${CHART_H}Z`,
    baselineY: tf === "1D" ? yOf(baseline) : null,
    up,
    stroke: up ? "var(--gain-ink)" : "var(--loss-ink)",
    fill: up ? "var(--brand-green)" : "var(--brand-red)",
    ticks,
    startLabel: formatTime(series[0].t, tf, true),
    endLabel: tf === "1D" ? "4:00 PM" : formatTime(series[series.length - 1].t, tf, true),
    yPct: (v: number) => (yOf(v) / CHART_H) * 100,
  };
}

/** The headline numbers for the latest point, or for the scrubbed one. */
export function readout(m: ChartModel, hover: number | null) {
  const i = hover ?? m.series.length - 1;
  const p = m.series[i];
  const change = p.v - m.baseline;
  const up = change >= 0;
  const sign = up ? "+" : "−";
  return {
    index: i,
    price: usd.format(p.v),
    change: `${sign}${usd.format(Math.abs(change))}`,
    pct: `${sign}${Math.abs((change / m.baseline) * 100).toFixed(2)}%`,
    up,
    label: hover === null ? rangeLabel[m.tf] : formatTime(p.t, m.tf),
    xPct: (i / (m.series.length - 1)) * 100,
    yPct: m.yPct(p.v),
  };
}
