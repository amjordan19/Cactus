"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import { StockRows } from "@/components/search/stock-rows";
import type { BoardRow } from "@/lib/market-board";

const sorts = {
  movers: { label: "Top movers", by: (a: BoardRow, b: BoardRow) => Math.abs(b.changePct) - Math.abs(a.changePct) },
  gainers: { label: "Gainers", by: (a: BoardRow, b: BoardRow) => b.changePct - a.changePct },
  losers: { label: "Losers", by: (a: BoardRow, b: BoardRow) => a.changePct - b.changePct },
  largest: { label: "Largest", by: (a: BoardRow, b: BoardRow) => (b.marketCap ?? 0) - (a.marketCap ?? 0) },
  price: { label: "Price", by: (a: BoardRow, b: BoardRow) => b.price - a.price },
  az: { label: "A–Z", by: (a: BoardRow, b: BoardRow) => a.symbol.localeCompare(b.symbol) },
} as const;
type SortKey = keyof typeof sorts;

/** A sector's stocks with sort chips: top movers first, or gainers, losers, size, price, A–Z. */
export function SectorStocks({ rows }: { rows: BoardRow[] }) {
  const [sort, setSort] = useState<SortKey>("movers");
  const sorted = [...rows].sort(sorts[sort].by);
  // Funds have no company value, so "Largest" only shows where it can sort.
  const keys = (Object.keys(sorts) as SortKey[]).filter((k) => k !== "largest" || rows.some((r) => r.marketCap));
  return (
    <>
      <div role="tablist" aria-label="Sort stocks" className="-mx-6 mb-3 flex gap-2 overflow-x-auto px-6 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {keys.map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={sort === k}
            onClick={() => setSort(k)}
            className={cn(
              "shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-semibold whitespace-nowrap transition-colors",
              sort === k
                ? "border-accent bg-accent text-accent-foreground"
                : "border-border text-muted hover:border-border-strong hover:text-foreground",
            )}
          >
            {sorts[k].label}
          </button>
        ))}
      </div>
      <StockRows rows={sorted} />
    </>
  );
}
