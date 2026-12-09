"use client";

import { useId, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/cn";
import {
  getBaseline,
  getSeries,
  timeframes,
  type Timeframe,
} from "@/lib/sample-market";

const W = 1000;
const H = 320;
const PAD_Y = 16;

const rangeLabel: Record<Timeframe, string> = {
  "1D": "Today",
  "1W": "Past week",
  "1M": "Past month",
  "3M": "Past 3 months",
  YTD: "Year to date",
  "1Y": "Past year",
  "5Y": "Past 5 years",
};

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

function formatTime(t: number, tf: Timeframe) {
  const d = new Date(t);
  const opts: Intl.DateTimeFormatOptions =
    tf === "1D"
      ? { hour: "numeric", minute: "2-digit" }
      : tf === "1W"
        ? { weekday: "short", hour: "numeric", minute: "2-digit" }
        : { month: "short", day: "numeric", year: "numeric" };
  return d.toLocaleString("en-US", { ...opts, timeZone: "America/New_York" });
}

/**
 * Hero price chart: green or red line (by the timeframe's change), scrub to read a price, switch
 * timeframes below. Data is sample data modeled on SPY.
 */
export function PriceChart() {
  const [tf, setTf] = useState<Timeframe>("1D");
  const [hover, setHover] = useState<number | null>(null);
  const gradId = useId();

  const series = getSeries(tf);
  const baseline = getBaseline(tf);

  const { path, area, yOf, min, max } = useMemo(() => {
    const vals = series.map((p) => p.v);
    let min = Math.min(...vals, tf === "1D" ? baseline : Infinity);
    let max = Math.max(...vals, tf === "1D" ? baseline : -Infinity);
    const pad = (max - min) * 0.06 || 1;
    min -= pad;
    max += pad;
    const yOf = (v: number) => PAD_Y + (1 - (v - min) / (max - min)) * (H - PAD_Y * 2);
    const xOf = (i: number) => (i / (series.length - 1)) * W;
    const path = series
      .map((p, i) => `${i ? "L" : "M"}${xOf(i).toFixed(2)},${yOf(p.v).toFixed(2)}`)
      .join("");
    return { path, area: `${path}L${W},${H}L0,${H}Z`, yOf, min, max };
  }, [series, baseline, tf]);

  // Line color follows the whole timeframe, not the scrubbed point.
  const trendUp = series[series.length - 1].v >= baseline;
  const stroke = trendUp ? "var(--gain)" : "var(--loss)";

  const idx = hover ?? series.length - 1;
  const point = series[idx];
  const change = point.v - baseline;
  const pct = (change / baseline) * 100;
  const up = change >= 0;

  function onMove(e: React.PointerEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    setHover(Math.round(f * (series.length - 1)));
  }

  const xPct = (idx / (series.length - 1)) * 100;
  const yPct = (yOf(point.v) / H) * 100;

  return (
    <section aria-label="SPY price chart" className="select-none">
      <div className="flex items-center gap-2">
        <h2 className="text-sm font-medium text-muted">
          <span className="font-semibold text-foreground">SPY</span> · S&amp;P 500 ETF
        </h2>
        <Badge>Sample data</Badge>
      </div>

      <p className="tabular mt-2 text-4xl font-semibold tracking-tight sm:text-5xl">
        {usd.format(point.v)}
      </p>
      <p className="tabular mt-1.5 text-sm font-medium">
        <span className={up ? "text-gain" : "text-loss"}>
          {up ? "+" : "−"}
          {usd.format(Math.abs(change))} ({up ? "+" : "−"}
          {Math.abs(pct).toFixed(2)}%)
        </span>{" "}
        <span className="text-muted">
          {hover === null ? rangeLabel[tf] : formatTime(point.t, tf)}
        </span>
      </p>

      <div
        className="relative mt-6 h-56 touch-none sm:h-72 lg:h-80"
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={() => setHover(null)}
        onPointerUp={(e) => e.pointerType !== "mouse" && setHover(null)}
      >
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          className="absolute inset-0 size-full overflow-visible"
          role="img"
          aria-label={`SPY ${rangeLabel[tf].toLowerCase()}, from ${usd.format(series[0].v)} to ${usd.format(series[series.length - 1].v)}. Range ${usd.format(min)} to ${usd.format(max)}.`}
        >
          <defs>
            <linearGradient id={gradId} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={stroke} stopOpacity="0.22" />
              <stop offset="100%" stopColor={stroke} stopOpacity="0" />
            </linearGradient>
          </defs>
          {tf === "1D" && (
            <line
              x1="0"
              x2={W}
              y1={yOf(baseline)}
              y2={yOf(baseline)}
              stroke="var(--subtle)"
              strokeDasharray="2 6"
              vectorEffect="non-scaling-stroke"
            />
          )}
          <path d={area} fill={`url(#${gradId})`} />
          <path
            d={path}
            fill="none"
            stroke={stroke}
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {hover !== null && (
          <>
            <div
              className="pointer-events-none absolute inset-y-0 w-px bg-white/25"
              style={{ left: `${xPct}%` }}
            />
            <div
              className="pointer-events-none absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full ring-4 ring-white/20"
              style={{ left: `${xPct}%`, top: `${yPct}%`, background: stroke }}
            />
          </>
        )}
      </div>

      <div
        role="tablist"
        aria-label="Timeframe"
        className="mt-5 flex justify-between gap-1 border-b border-border pb-4 sm:justify-start sm:gap-2"
      >
        {timeframes.map((t) => (
          <button
            key={t}
            role="tab"
            type="button"
            aria-selected={t === tf}
            onClick={() => {
              setTf(t);
              setHover(null);
            }}
            className={cn(
              "rounded-md px-2.5 py-1.5 text-xs font-semibold sm:px-3 sm:text-sm",
              t === tf
                ? "bg-white text-background"
                : "text-muted hover:bg-surface-hover hover:text-foreground",
            )}
          >
            {t}
          </button>
        ))}
      </div>
    </section>
  );
}
