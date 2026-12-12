"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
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
export type SortKey = keyof typeof sorts;

/** A list of stocks with one sort menu at the top. */
export function SectorStocks({ rows, initial = "movers", title, note }: { rows: BoardRow[]; initial?: SortKey; title: string; note?: string }) {
  const [sort, setSort] = useState<SortKey>(initial);
  const sorted = [...rows].sort(sorts[sort].by);
  // Funds have no company value, so "Largest" only shows where it can sort.
  const keys = (Object.keys(sorts) as SortKey[]).filter((k) => k !== "largest" || rows.some((r) => r.marketCap));
  return (
    <>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
          {note && <p className="mt-1 text-sm text-muted">{note}</p>}
        </div>
        <label className="relative shrink-0">
          <span className="sr-only">Sort by</span>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="h-10 appearance-none rounded-full border border-border bg-surface pr-9 pl-4 text-sm font-semibold hover:border-border-strong"
          >
            {keys.map((k) => (
              <option key={k} value={k}>
                {sorts[k].label}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted" />
        </label>
      </div>
      <StockRows rows={sorted} />
    </>
  );
}
