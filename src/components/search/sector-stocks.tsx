"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp } from "lucide-react";
import { cn } from "@/lib/cn";
import { Spark } from "@/components/portfolio/sections";
import { StockLogo } from "@/components/stocks/stock-logo";
import type { BoardRow } from "@/lib/market-board";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

/** Company value, from millions of dollars: "$3.4T", "$512B", "$48B". */
function cap(m?: number) {
  if (!m) return "—";
  if (m >= 1e6) return `$${(m / 1e6).toFixed(1)}T`;
  if (m >= 1e3) return `$${Math.round(m / 1e3)}B`;
  return `$${Math.round(m)}M`;
}

type Col = "name" | "cap" | "price" | "change";
/** How a list opens. "movers" is the biggest moves either way (Top movers). */
export type SortKey = "movers" | "gainers" | "losers" | "largest" | "price" | "az" | "list";
/** "list" keeps the list's own order (e.g. highest dividend first). */
type Sort = { col: Col | "move" | "list"; desc: boolean };

const fromKey: Record<SortKey, Sort> = {
  movers: { col: "move", desc: true },
  gainers: { col: "change", desc: true },
  losers: { col: "change", desc: false },
  largest: { col: "cap", desc: true },
  price: { col: "price", desc: true },
  az: { col: "name", desc: false },
  list: { col: "list", desc: false },
};

const value = (r: BoardRow, col: Sort["col"]) =>
  col === "move" ? Math.abs(r.changePct) : col === "change" ? r.changePct : col === "price" ? r.price : col === "cap" ? (r.marketCap ?? -1) : 0;

function Head({ col, label, sort, onTap, className }: { col: Col; label: string; sort: Sort; onTap: (c: Col) => void; className?: string }) {
  const on = sort.col === col || (col === "change" && sort.col === "move");
  const Arrow = sort.desc ? ArrowDown : ArrowUp;
  return (
    <button
      type="button"
      onClick={() => onTap(col)}
      aria-label={`Sort by ${label}`}
      className={cn("flex items-center gap-0.5 text-xs font-semibold whitespace-nowrap", on ? "text-foreground" : "text-muted hover:text-foreground", className)}
    >
      {label}
      {on && (sort.col === "move" ? <span className="text-[10px]">±</span> : <Arrow className="size-3" />)}
    </button>
  );
}

/**
 * A list of stocks as columns. Tap a column's title to sort by it; tap it
 * again to flip the order.
 */
export function SectorStocks({ rows, initial = "movers", title, note }: { rows: BoardRow[]; initial?: SortKey; title: string; note?: string }) {
  const [sort, setSort] = useState<Sort>(fromKey[initial]);
  const hasCap = rows.some((r) => r.marketCap);
  const sorted = sort.col === "list" ? rows : [...rows].sort((a, b) => {
    if (sort.col === "name") return sort.desc ? b.symbol.localeCompare(a.symbol) : a.symbol.localeCompare(b.symbol);
    const d = value(a, sort.col) - value(b, sort.col);
    return sort.desc ? -d : d;
  });
  // First tap: names A–Z, numbers biggest first. Next tap flips it.
  const tap = (col: Col) => setSort((s) => (s.col === col ? { col, desc: !s.desc } : { col, desc: col !== "name" }));

  const grid = hasCap ? "grid-cols-[minmax(0,1fr)_44px_68px_60px] sm:grid-cols-[minmax(0,1fr)_64px_84px_70px]" : "grid-cols-[minmax(0,1fr)_72px_62px] sm:grid-cols-[minmax(0,1fr)_84px_70px]";
  return (
    <>
      <div className="mb-4">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
        {note && <p className="mt-1 text-sm text-muted">{note}</p>}
      </div>
      <div className="overflow-hidden rounded-card border border-border bg-surface">
        <div className={cn("grid items-center gap-1.5 border-b border-border bg-surface-raised/40 px-3.5 py-2.5 sm:px-5", grid)}>
          <Head col="name" label="Stock" sort={sort} onTap={tap} />
          {hasCap && <Head col="cap" label="Value" sort={sort} onTap={tap} className="justify-end" />}
          <Head col="price" label="Price" sort={sort} onTap={tap} className="justify-end" />
          <Head col="change" label="Today" sort={sort} onTap={tap} className="justify-end" />
        </div>
        <ul className="divide-y divide-border">
          {sorted.map((r) => {
            const up = r.changePct >= 0;
            return (
              <li key={r.symbol}>
                <Link href={`/stocks/${r.symbol}`} className={cn("grid items-center gap-1.5 px-3.5 py-3 transition-colors hover:bg-surface-raised/60 sm:px-5", grid)}>
                  <span className="flex min-w-0 items-center gap-2">
                    <StockLogo symbol={r.symbol} className="size-7 sm:size-8" />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold">{r.symbol}</span>
                      <span className="block truncate text-xs text-muted">{r.note ?? r.name}</span>
                    </span>
                    <Spark values={r.spark} up={up} className="ml-auto hidden h-7 w-16 shrink-0 sm:block" />
                  </span>
                  {hasCap && <span className="tabular text-right text-xs text-muted">{cap(r.marketCap)}</span>}
                  <span className="tabular text-right text-[13px] font-semibold sm:text-sm">{usd.format(r.price)}</span>
                  <span className="text-right">
                    <span
                      className={cn(
                        "tabular inline-block rounded-md px-1 py-0.5 text-[11px] font-semibold sm:px-1.5 sm:text-xs text-white dark:text-black",
                        up ? "bg-gain" : "bg-loss",
                      )}
                    >
                      {up ? "+" : "−"}
                      {Math.abs(r.changePct).toFixed(2)}%
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
      <p className="mt-2 text-xs text-subtle">Tap a column to sort. Tap it again to flip the order.</p>
    </>
  );
}
