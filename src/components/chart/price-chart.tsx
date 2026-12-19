"use client";

import { StockLogo } from "@/components/stocks/stock-logo";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { attachScrub } from "@/lib/chart-gesture";
import { cn } from "@/lib/cn";
import { CHART_H, CHART_W, buildChart, readout } from "@/lib/chart-model";
import { useBooks } from "@/lib/books";
import { usePriceVersion } from "@/lib/live-prices";
import { asOfFor, liveQuotes, pricesAsOf, registerQuote, timeframes, type Account, type LiveQuote, type Position, type Timeframe } from "@/lib/sample-market";

/**
 * The centerpiece, in the style of modern trading apps: a big price, an open
 * chart with no frame, and timeframes underneath. Line, fill and the active
 * timeframe are green when the timeframe is up and red when it is down.
 *
 * data-c attributes mark the parts the standalone mockup updates; keep them.
 */
export function PriceChart({
  title,
  positions,
  quotes,
  account: givenAccount,
  book,
  logo,
  fit,
}: {
  /** Home: size the plot to the screen so the row under it shows without
   *  scrolling (minus the status bar, top bar and tab bar). */
  fit?: boolean;
  /** A stock's ticker: its logo shows beside the title. */
  logo?: string;
  /** Shown above the value, e.g. "Individual" or a club's name. */
  title: string;
  /** What's held; the chart shows its combined value. */
  positions: Position[];
  /** Prices for tickers outside the saved snapshot (looked up on the server). */
  quotes?: Record<string, LiveQuote>;
  /** For an account or club: its cash and trades, so the chart shows what it
   *  was really worth (just cash before the first buy). */
  account?: Account;
  /** Read the account from your books ("me" or a club), so new trades show. */
  book?: string;
}) {
  const books = useBooks();
  const live = book ? books.get(book) : undefined;
  const account = live?.account ?? givenAccount;
  // Before anything reads the series for these tickers.
  // A newer price fetched in the browser since the page loaded wins.
  for (const [sym, q] of Object.entries(quotes ?? {})) if (!(liveQuotes[sym]?.t > q.t)) registerQuote(sym, q);
  const [tf, setTf] = useState<Timeframe>("1D");
  const [hover, setHover] = useState<number | null>(null);
  const gradId = useId();

  const accountKey = JSON.stringify(account ?? null);
  const prices = usePriceVersion();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const m = useMemo(() => buildChart(tf, positions, account), [tf, positions, accountKey, prices]);
  const r = readout(m, hover);

  const plotRef = useRef<HTMLDivElement>(null);
  const points = useRef(m.series.length);
  useEffect(() => {
    points.current = m.series.length;
  }, [m]);
  useEffect(() => {
    const el = plotRef.current;
    if (!el) return;
    return attachScrub(el, {
      scrub: (x) => {
        const box = el.getBoundingClientRect();
        const f = Math.min(1, Math.max(0, (x - box.left) / box.width));
        setHover(Math.round(f * (points.current - 1)));
      },
      end: () => setHover(null),
    });
  }, []);

  return (
    <section
      data-chart
      data-positions={JSON.stringify(positions)}
      data-account={account ? JSON.stringify(account) : undefined}
      aria-label={`${title} portfolio value`}
      className="relative flex flex-col select-none"
    >
      {/* Headline */}
      <div>
        <div className="flex min-w-0 items-center gap-2">
          {logo && <StockLogo symbol={logo} className="size-7 shrink-0" />}
          <h1 className="min-w-0 truncate text-lg font-semibold tracking-tight" title={title}>
            {title}
          </h1>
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
        <p className="mt-2 truncate text-xs text-subtle">{asOfFor([...positions.map((p) => p.symbol), ...(account?.trades.map((t) => t.symbol) ?? [])]) ?? pricesAsOf ?? "Sample data"}</p>
      </div>

      {/* Plot: just the line. The time of the scrubbed point floats above it. */}
      <div
        data-c="plot"
        ref={plotRef}
        className={cn(
          "relative touch-pan-y sm:mt-12 sm:h-80",
          fit
            ? "mt-9 h-[clamp(6.5rem,calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-34.5rem),15rem)]"
            : "mt-12 h-60",
        )}
      >
        <div
          data-c="tip"
          className={cn(
            "tabular pointer-events-none absolute -top-7 -translate-x-1/2 text-xs font-medium whitespace-nowrap text-muted",
            hover === null && "hidden",
          )}
          style={{ left: `${Math.min(92, Math.max(8, r.xPct))}%` }}
        >
          {r.time}
        </div>

        <div className="absolute inset-0">
          <svg
            viewBox={`0 0 ${CHART_W} ${CHART_H}`}
            preserveAspectRatio="none"
            className="absolute inset-0 size-full overflow-visible"
            role="img"
            aria-label={`${title}, ${r.label.toLowerCase()}: ${r.change} (${r.pct}).`}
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
              "pointer-events-none absolute inset-y-0 w-px bg-foreground/20",
              hover === null && "hidden",
            )}
            style={{ left: `${r.xPct}%` }}
          />
          <div
            data-c="dot"
            className={cn(
              "pointer-events-none absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-surface shadow-[0_2px_8px_rgba(11,11,38,0.35)] dark:shadow-none",
              hover === null && "hidden",
            )}
            style={{ left: `${r.xPct}%`, top: `${r.yPct}%`, background: m.stroke }}
          />
        </div>
      </div>

      {/* Timeframes */}
      <div className="mt-5 border-b border-border pb-4">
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
                "rounded-full px-2.5 py-1.5 text-xs font-bold sm:px-4 sm:text-sm",
                t !== tf && "text-muted hover:bg-surface-hover hover:text-foreground",
                t === tf && (m.up ? "bg-gain text-white dark:text-black" : "bg-loss text-white dark:text-black"),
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
