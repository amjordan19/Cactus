"use client";

import { useId, useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { CHART_H, CHART_W, buildChart, readout } from "@/lib/chart-model";
import { timeframes, type Timeframe } from "@/lib/sample-market";

/**
 * The centerpiece, in the style of modern trading apps: a big price, an open
 * chart with no frame, and timeframes underneath. Line, fill and the active
 * timeframe are green when the timeframe is up and red when it is down.
 *
 * data-c attributes mark the parts the standalone mockup updates; keep them.
 */
export function PriceChart() {
  const [tf, setTf] = useState<Timeframe>("1D");
  const [hover, setHover] = useState<number | null>(null);
  const gradId = useId();

  const m = useMemo(() => buildChart(tf), [tf]);
  const r = readout(m, hover);

  function onMove(e: React.PointerEvent<HTMLDivElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (e.clientX - box.left) / box.width));
    setHover(Math.round(f * (m.series.length - 1)));
  }

  return (
    <section
      data-chart
      aria-label="SPY price chart"
      className="relative flex flex-col select-none"
    >
      {/* Headline */}
      <div>
        <div className="flex items-center gap-2">
          <span className="rounded-md bg-navy px-2 py-0.5 text-xs font-semibold tracking-wide text-white">
            SPY
          </span>
          <span className="text-sm font-medium text-muted">S&amp;P 500 ETF</span>
          <span className="text-xs text-subtle">· Sample data</span>
        </div>
        <p
          data-c="price"
          className="tabular mt-3 text-[44px] leading-none font-semibold tracking-[-0.035em] sm:text-[56px]"
        >
          {r.price}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <span
            data-c="chip"
            className={cn(
              "tabular inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-semibold",
              r.up ? "bg-gain/10 text-gain" : "bg-loss/10 text-loss",
            )}
          >
            <svg
              data-c="arrow"
              viewBox="0 0 10 10"
              className={cn("size-2.5", !r.up && "rotate-180")}
              aria-hidden="true"
            >
              <path d="M5 1 9.5 8.5h-9Z" fill="currentColor" />
            </svg>
            <span data-c="change">{r.change}</span>
            <span className="opacity-40">·</span>
            <span data-c="pct">{r.pct}</span>
          </span>
          <span data-c="label" className="text-muted">
            {r.label}
          </span>
        </div>
      </div>

      {/* Plot: line area on the left, price gutter on the right */}
      <div
        data-c="plot"
        className="relative mt-8 h-60 touch-none sm:h-80"
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={() => setHover(null)}
        onPointerUp={(e) => e.pointerType !== "mouse" && setHover(null)}
      >
        {m.ticks.map((t, i) => (
          <div
            key={i}
            data-c="tick"
            className="pointer-events-none absolute inset-x-0 flex items-center gap-3"
            style={{ top: `${t.top}%` }}
          >
            <div className="flex-1 border-t border-border" />
            <span className="tabular w-12 text-right text-[11px] font-medium text-subtle">
              {t.label}
            </span>
          </div>
        ))}

        <div className="absolute inset-y-0 left-0 right-[60px]">
          <svg
            viewBox={`0 0 ${CHART_W} ${CHART_H}`}
            preserveAspectRatio="none"
            className="absolute inset-0 size-full overflow-visible"
            role="img"
            aria-label={`SPY, ${r.label.toLowerCase()}: ${r.change} (${r.pct}).`}
          >
            <defs>
              <linearGradient id={gradId} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor={m.fill} stopOpacity="0.22" />
                <stop offset="100%" stopColor={m.fill} stopOpacity="0" />
              </linearGradient>
            </defs>
            <line
              data-c="baseline"
              x1="0"
              x2={CHART_W}
              y1={m.baselineY ?? 0}
              y2={m.baselineY ?? 0}
              stroke="var(--subtle)"
              strokeDasharray="1 5"
              strokeLinecap="round"
              strokeWidth="1.5"
              vectorEffect="non-scaling-stroke"
              visibility={m.baselineY === null ? "hidden" : "visible"}
            />
            <path data-c="area" d={m.area} fill={`url(#${gradId})`} />
            <path
              data-c="line"
              d={m.line}
              fill="none"
              stroke={m.stroke}
              strokeWidth="2.25"
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>

          <div
            data-c="cursor"
            className={cn(
              "pointer-events-none absolute inset-y-0 w-px bg-navy/20",
              hover === null && "hidden",
            )}
            style={{ left: `${r.xPct}%` }}
          />
          <div
            data-c="dot"
            className={cn(
              "pointer-events-none absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white shadow-[0_2px_8px_rgba(11,11,38,0.35)]",
              hover === null && "hidden",
            )}
            style={{ left: `${r.xPct}%`, top: `${r.yPct}%`, background: m.stroke }}
          />
        </div>
      </div>

      {/* Time axis */}
      <div className="flex justify-between pt-3 pr-[60px] text-xs font-medium text-subtle">
        <span data-c="start">{m.startLabel}</span>
        <span data-c="end">{m.endLabel}</span>
      </div>

      {/* Timeframes */}
      <div className="mt-4 border-b border-border pb-4">
        <div
          role="tablist"
          aria-label="Timeframe"
          className="flex justify-between gap-1 sm:justify-start"
        >
          {timeframes.map((t) => (
            <button
              key={t}
              role="tab"
              type="button"
              data-c="tab"
              aria-selected={t === tf}
              onClick={() => {
                setTf(t);
                setHover(null);
              }}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-bold sm:px-4 sm:text-sm",
                t !== tf && "text-muted hover:bg-surface-hover hover:text-foreground",
                t === tf && (m.up ? "bg-gain text-white" : "bg-loss text-white"),
              )}
            >
              {t}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
