/**
 * Sample market data modeled on SPY. NOT live prices.
 *
 * Daily closes are generated from monthly anchor levels that follow SPY's
 * actual path (approximate month-end closes), filled in with a seeded random
 * walk so every load draws the same chart. Intraday series hang off the last
 * daily close. Replace with a real market data feed in a later step.
 */

import liveQuotesData from "./live-quotes.json";

/** `f`: money added so far (deposits), so charts can leave it out of gains. */
export type Point = { t: number; v: number; f?: number };

/** Real prices saved by scripts/fetch-quotes.mjs, when a Finnhub key is set. */
export type LiveQuote = { price: number; prevClose: number; open: number; high: number; low: number; t: number };
const live = liveQuotesData as { fetchedAt?: number; quotes?: Record<string, LiveQuote> };
export const liveQuotes: Record<string, LiveQuote> = { ...(live.quotes ?? {}) };

/** True for tickers in the saved snapshot (not ones added later by lookup). */
export const inSnapshot = (symbol: string) => !!live.quotes?.[symbol];

/** Adds a price fetched for a ticker outside the snapshot (e.g. from Search). */
export function registerQuote(symbol: string, q: LiveQuote) {
  const had = liveQuotes[symbol];
  if (had && had.t === q.t && had.price === q.price) return;
  liveQuotes[symbol] = q;
  for (const k of [...symbolCache.keys()]) if (k.startsWith(`${symbol}:`)) symbolCache.delete(k);
}

/** "Prices as of Dec 18, 4:00 PM ET" for a quote time. */
export const asOfLabel = (t: number) =>
  `Prices as of ${new Date(t).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/New_York",
  })} ET`;

/** When the saved prices are from, or null when prices are sample. */
export const pricesAsOf = live.quotes?.SPY ? asOfLabel(live.quotes.SPY.t) : null;

/** The newest real price time among these tickers, as a label. */
export function asOfFor(symbols: string[]) {
  const t = Math.max(0, ...symbols.map((s) => liveQuotes[s]?.t ?? 0));
  return t ? asOfLabel(t) : pricesAsOf;
}
export type Timeframe = "1D" | "1W" | "1M" | "3M" | "YTD" | "1Y" | "5Y";
export const timeframes: Timeframe[] = ["1D", "1W", "1M", "3M", "YTD", "1Y", "5Y"];

// Approximate SPY month-end closes. Later months are an estimate of the trend.
const anchors: [string, number][] = [
  ["2021-12-31", 474.96], ["2022-03-31", 451.64], ["2022-06-30", 377.25],
  ["2022-09-30", 357.18], ["2022-12-30", 382.43], ["2023-03-31", 409.39],
  ["2023-06-30", 443.28], ["2023-09-29", 427.48], ["2023-10-31", 418.2],
  ["2023-12-29", 475.31], ["2024-03-28", 523.07], ["2024-04-30", 501.98],
  ["2024-06-28", 544.22], ["2024-08-30", 563.68], ["2024-09-30", 573.76],
  ["2024-12-31", 586.08], ["2025-02-28", 594.18], ["2025-03-31", 559.39],
  ["2025-04-08", 496.48], ["2025-04-30", 554.54], ["2025-06-30", 617.85],
  ["2025-08-29", 645.05], ["2025-09-30", 666.18], ["2025-10-31", 682.06],
  ["2025-12-31", 684.2], ["2026-02-27", 691.5], ["2026-04-30", 702.3],
  ["2026-06-30", 716.4], ["2026-08-31", 722.9], ["2026-10-30", 734.1],
  ["2026-12-09", 741.8],
];

export function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function gaussian(rand: () => number) {
  const u = Math.max(rand(), 1e-9);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
}

const DAY = 86_400_000;
const utc = (d: string) => Date.parse(`${d}T21:00:00Z`); // 4pm New York close

function tradingDays(from: number, to: number) {
  const days: number[] = [];
  for (let t = from + DAY; t <= to; t += DAY) {
    const wd = new Date(t).getUTCDay();
    if (wd !== 0 && wd !== 6) days.push(t);
  }
  return days;
}

/** Brownian bridge in log space between consecutive anchors. */
function buildDaily(): Point[] {
  const rand = mulberry32(19_501);
  const out: Point[] = [{ t: utc(anchors[0][0]), v: anchors[0][1] }];
  for (let i = 1; i < anchors.length; i++) {
    const start = out[out.length - 1];
    const end = { t: utc(anchors[i][0]), v: anchors[i][1] };
    const days = tradingDays(start.t, end.t);
    const n = days.length;
    const walk = [0];
    for (let k = 0; k < n; k++) walk.push(walk[k] + gaussian(rand) * 0.0095);
    const drift = Math.log(end.v / start.v);
    for (let k = 1; k <= n; k++) {
      const f = k / n;
      const bridged = walk[k] - f * walk[n] + f * drift;
      out.push({ t: days[k - 1], v: +(start.v * Math.exp(bridged)).toFixed(2) });
    }
  }
  return out;
}

const daily = buildDaily();
const lastClose = daily[daily.length - 1];

function intraday(days: number, stepMin: number, seed: number): Point[] {
  const rand = mulberry32(seed);
  const sessionDays = daily.slice(-days);
  const pts: Point[] = [];
  sessionDays.forEach((d, i) => {
    const prev = daily[daily.length - days - 1 + i].v;
    const open = d.t - 6.5 * 3_600_000;
    const steps = Math.round(390 / stepMin);
    const walk = [0];
    for (let k = 0; k < steps; k++)
      walk.push(walk[k] + gaussian(rand) * 0.0011 * Math.sqrt(stepMin / 5));
    const drift = Math.log(d.v / prev);
    for (let k = 0; k <= steps; k++) {
      const f = k / steps;
      const v = prev * Math.exp(walk[k] - f * walk[steps] + f * drift);
      pts.push({ t: open + k * stepMin * 60_000, v: +v.toFixed(2) });
    }
  });
  return pts;
}

const cache = new Map<Timeframe, Point[]>();

export function getSeries(tf: Timeframe): Point[] {
  const hit = cache.get(tf);
  if (hit) return hit;
  const end = lastClose.t;
  const since = (ms: number) => daily.filter((p) => p.t >= end - ms);
  let s: Point[];
  switch (tf) {
    case "1D":
      s = intraday(1, 5, 7);
      break;
    case "1W":
      s = intraday(5, 30, 11);
      break;
    case "1M":
      s = since(31 * DAY);
      break;
    case "3M":
      s = since(92 * DAY);
      break;
    case "YTD": {
      const jan1 = Date.UTC(new Date(end).getUTCFullYear(), 0, 1);
      s = daily.filter((p) => p.t >= jan1);
      break;
    }
    case "1Y":
      s = since(366 * DAY);
      break;
    case "5Y":
      s = daily.filter((_, i) => i % 3 === 0 || i === daily.length - 1);
      break;
  }
  cache.set(tf, s);
  return s;
}

/** Previous close: the baseline for 1D change. */
export function getBaseline(tf: Timeframe) {
  if (tf === "1D") return daily[daily.length - 2].v;
  return getSeries(tf)[0].v;
}

/* ------------------------------------------------------------------ */
/* Other sample instruments, derived from SPY so they move together but */
/* not identically. Each ends at its listed price.                      */

export type Position = { symbol: string; shares: number };

export const instruments: Record<string, { name: string; ratio: number; seed: number; vol?: number }> = {
  SPY: { name: "SPDR S&P 500 ETF Trust", ratio: 1, seed: 0 },
  QQQ: { name: "Invesco QQQ Trust", ratio: 618.42 / 741.8, seed: 3 },
  VTI: { name: "Vanguard Total Stock Market ETF", ratio: 334.75 / 741.8, seed: 5 },
  AAPL: { name: "Apple", ratio: 281.16 / 741.8, seed: 7, vol: 1.4 },
  MSFT: { name: "Microsoft", ratio: 512.9 / 741.8, seed: 11, vol: 1.2 },
  NVDA: { name: "NVIDIA", ratio: 186.34 / 741.8, seed: 13, vol: 2.2 },
};

const symbolCache = new Map<string, Point[]>();

export function getSymbolSeries(symbol: string, tf: Timeframe): Point[] {
  const key = `${symbol}:${tf}`;
  const hit = symbolCache.get(key);
  if (hit) return hit;
  const base = getSeries(tf);
  const inst = instruments[symbol] ?? { name: symbol, ratio: 1, seed: hashSeed(symbol), vol: 1.5 };
  let s = base;
  if (inst.seed) {
    const rand = mulberry32(inst.seed * 97 + timeframes.indexOf(tf));
    const vol = (tf === "1D" || tf === "1W" ? 0.0012 : 0.006) * (inst.vol ?? 1);
    const w = [0];
    for (let i = 1; i < base.length; i++) w.push(w[i - 1] + gaussian(rand) * vol);
    const end = w[w.length - 1];
    s = base.map((p, i) => ({ t: p.t, v: +(p.v * inst.ratio * Math.exp(w[i] - end)).toFixed(2) }));
  }
  const q = liveQuotes[symbol];
  if (q) s = anchor(s, q, tf);
  symbolCache.set(key, s);
  return s;
}

function hashSeed(symbol: string) {
  let h = 17;
  for (const ch of symbol) h = (h * 31 + ch.charCodeAt(0)) % 9973;
  return h + 101;
}

/**
 * Pins a sample series to a real quote: it ends at the real price, and the
 * 1D line starts at the real previous close. Dates shift so the last point
 * is the quote's time. The path in between stays approximate.
 */
function anchor(s: Point[], q: LiveQuote, tf: Timeframe): Point[] {
  const n = s.length - 1;
  const shift = q.t > s[n].t ? q.t - s[n].t : 0;
  if (tf === "1D") {
    const k = q.prevClose / s[0].v;
    const c = Math.log(q.price / (s[n].v * k));
    return s.map((p, i) => ({ t: p.t + shift, v: +(p.v * k * Math.exp((c * i) / n)).toFixed(2) }));
  }
  const k = q.price / s[n].v;
  return s.map((p) => ({ t: p.t + shift, v: +(p.v * k).toFixed(2) }));
}

/** Combined value of positions over a timeframe. */
/** A buy (positive shares) or sell (negative) at a price and time. */
export type Trade = { symbol: string; shares: number; price: number; t: number };

/** An account's real history: the cash it started with and every trade since. */
export type Account = { start: number; trades: Trade[]; deposits?: { amount: number; t: number }[] };

/**
 * Value of an account over a timeframe: cash plus what it owned at each point.
 * Before the first trade it is just the starting cash, so a long range shows
 * a flat line until the first buy instead of the stock's own history.
 */
export function getAccountSeries(account: Account, tf: Timeframe): Point[] {
  const symbols = [...new Set(account.trades.map((t) => t.symbol))];
  const parts = symbols.map((s) => getSymbolSeries(s, tf));
  // The dates come from the newest price. A stock sold long ago can have an
  // old one, and using its dates would push every later trade off the chart.
  const base = [getSymbolSeries("SPY", tf), ...parts].reduce((a, b) => (b[b.length - 1].t > a[a.length - 1].t ? b : a));
  const last = base.length - 1;
  // The first point that counts something made at time t. Anything after the
  // latest price (e.g. a trade you just made) shows at the end.
  const firstAt = (t: number) => {
    const k = base.findIndex((pt) => t <= pt.t);
    return k < 0 ? last : k;
  };
  const trades = account.trades.map((tr) => ({ ...tr, j: symbols.indexOf(tr.symbol), k: firstAt(tr.t) }));
  // The path between real prices is approximate, but every fill is a real one:
  // bend each stock's path through them. A trade then never shows as a jump,
  // and the gain since is the real one.
  const paths = parts.map((s, j) => throughFills(s, trades.filter((tr) => tr.j === j && tr.t > base[0].t)));
  const deposits = (account.deposits ?? []).map((d) => ({ ...d, k: firstAt(d.t) }));
  return base.map((pt, i) => {
    let v = account.start;
    for (const tr of trades) if (tr.k <= i) v += tr.shares * (paths[tr.j][i] - tr.price);
    let added = 0;
    for (const d of deposits) if (d.k <= i) added += d.amount;
    // v is what it was really worth; f is what charts leave out of the line.
    return { t: pt.t, v: v + added, f: added };
  });
}

/** A stock's path bent to pass through known prices, keeping its start and its latest price. */
function throughFills(series: Point[], fills: { k: number; price: number }[]): number[] {
  const last = series.length - 1;
  const off = new Map<number, number>();
  for (const f of fills) if (f.k > 0 && f.k < last && f.price > 0) off.set(f.k, Math.log(f.price / series[f.k].v));
  off.set(0, 0).set(last, 0);
  const pins = [...off].sort((a, b) => a[0] - b[0]);
  let n = 0;
  return series.map((p, i) => {
    while (n < pins.length - 2 && i > pins[n + 1][0]) n++;
    const [k0, o0] = pins[n];
    const [k1, o1] = pins[n + 1];
    return p.v * Math.exp(o0 + ((o1 - o0) * (i - k0)) / (k1 - k0));
  });
}

export function getPortfolioSeries(positions: Position[], tf: Timeframe): Point[] {
  const parts = positions.map((p) => getSymbolSeries(p.symbol, tf));
  return parts[0].map((pt, i) => ({
    t: pt.t,
    v: positions.reduce((sum, p, j) => sum + parts[j][i].v * p.shares, 0),
  }));
}
