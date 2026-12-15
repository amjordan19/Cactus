"use client";

import { useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { nameOf } from "@/lib/books";
import { getSymbolSeries, liveQuotes, type Timeframe } from "@/lib/sample-market";
import { Sheet } from "@/components/club/club-view";
import { StockLogo } from "@/components/stocks/stock-logo";
import marketCaps from "@/lib/market-caps.json";
import companyInfo from "@/lib/company-info.json";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const ranges: Timeframe[] = ["1D", "1W", "1M", "1Y"];
const info = companyInfo as Record<string, { high52?: number; low52?: number; divYield?: number }>;

/** Market cap from millions of dollars: $4.96T, $518B, $79M. */
function cap(m?: number) {
  if (!m) return "—";
  if (m >= 1e6) return `$${(m / 1e6).toFixed(2)}T`;
  if (m >= 1e3) return `$${(m / 1e3).toFixed(0)}B`;
  return `$${m.toFixed(0)}M`;
}

/** The stock's line for one range, filling the card, green or red by the change. */
function MiniChart({ values, up }: { values: number[]; up: boolean }) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const pts = values.map((v, i) => [(i / (values.length - 1)) * 100, 46 - ((v - min) / (max - min || 1)) * 42] as const);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(2)},${y.toFixed(2)}`).join("");
  const color = up ? "var(--gain)" : "var(--loss)";
  const id = up ? "peek-up" : "peek-down";
  return (
    <svg viewBox="0 0 100 50" preserveAspectRatio="none" className="h-36 w-full" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.18" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line}L100,50L0,50Z`} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="1.6" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * A quick look at a stock picked from search: price, today's (or the range's)
 * change, a small chart with a few ranges, and the key numbers. `children`
 * are the buttons for what to do next (buy, choose it for a proposal).
 */
export function StockPeek({ symbol, onClose, children }: { symbol: string; onClose: () => void; children?: React.ReactNode }) {
  const [tf, setTf] = useState<Timeframe>("1D");
  const series = getSymbolSeries(symbol, tf);
  const q = liveQuotes[symbol];
  const day = getSymbolSeries(symbol, "1D");
  const price = q?.price ?? series[series.length - 1].v;
  const base = tf === "1D" ? (q?.prevClose ?? day[0].v) : series[0].v;
  const change = price - base;
  const pct = (change / base) * 100;
  const up = change >= 0;
  const values = [...series.map((p) => p.v).slice(0, -1), price];
  const facts = info[symbol];
  const stats: [string, string][] = [
    ["Open", usd.format(q?.open ?? day[0].v)],
    ["Previous close", usd.format(q?.prevClose ?? day[0].v)],
    ["Today's high", usd.format(q?.high ?? Math.max(...day.map((p) => p.v)))],
    ["Today's low", usd.format(q?.low ?? Math.min(...day.map((p) => p.v)))],
    ["Market value", cap((marketCaps as Record<string, number>)[symbol])],
    ["52-week range", facts?.low52 && facts.high52 ? `${usd.format(facts.low52)} – ${usd.format(facts.high52)}` : "—"],
  ];

  return (
    <Sheet title={symbol} onClose={onClose}>
      <div className="-mt-3 flex items-center gap-3">
        <StockLogo symbol={symbol} className="size-10" />
        <p className="min-w-0 flex-1 truncate text-sm text-muted">{nameOf(symbol)}</p>
      </div>
      <p className="tabular mt-4 text-3xl font-semibold tracking-tight">{usd.format(price)}</p>
      <p className={cn("tabular mt-0.5 text-sm font-semibold", up ? "text-gain" : "text-loss")}>
        {up ? "▲" : "▼"} {up ? "+" : "−"}
        {usd.format(Math.abs(change))} ({Math.abs(pct).toFixed(2)}%)
        <span className="ml-1 font-normal text-muted">{tf === "1D" ? "Today" : `Past ${{ "1W": "week", "1M": "month", "1Y": "year" }[tf as "1W"]}`}</span>
      </p>
      <div className="-mx-1 mt-3">
        <MiniChart values={values} up={up} />
      </div>
      <div className="mt-2 flex gap-1">
        {ranges.map((r) => (
          <button
            key={r}
            type="button"
            aria-pressed={tf === r}
            onClick={() => setTf(r)}
            className={cn(
              "rounded-full px-3 py-1 text-xs font-semibold transition-colors",
              tf === r ? (up ? "bg-gain text-white dark:text-black" : "bg-loss text-white dark:text-black") : "text-muted hover:text-foreground",
            )}
          >
            {r}
          </button>
        ))}
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-x-5 gap-y-2.5 border-t border-border pt-4 text-sm">
        {stats.map(([k, v]) => (
          <div key={k} className="min-w-0">
            <dt className="text-xs text-muted">{k}</dt>
            <dd className="tabular truncate font-medium">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-5 space-y-2">{children}</div>
      <Link href={`/stocks/${symbol}`} className="mt-3 block text-center text-xs font-semibold text-muted hover:text-foreground">
        See full stock page
      </Link>
    </Sheet>
  );
}
