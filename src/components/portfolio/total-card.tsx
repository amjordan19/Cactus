"use client";

import Link from "next/link";
import { ChevronDown, Plus } from "lucide-react";
import { cn } from "@/lib/cn";
import { totalsOf, useBooks } from "@/lib/books";
import type { TotalPart } from "@/lib/sample-portfolio";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const signed = (n: number) => `${n >= 0 ? "+" : "−"}${usd.format(Math.abs(n))}`;

/**
 * The slim row under the Home chart: Total on Cactus (everything you have,
 * your own account plus your share of each club) beside your buying power.
 * Tap the total to open the breakdown underneath. A checkbox toggles it, so
 * it works without JavaScript.
 */
export function TotalRow() {
  const books = useBooks();
  const t = totalsOf(books);
  const buyingPower = books.me.cash;
  return (
    <div className="group/total flex flex-wrap rounded-card border border-border bg-surface">
      <input id="total-breakdown" type="checkbox" className="peer sr-only" />
      <label
        htmlFor="total-breakdown"
        className="min-w-0 flex-1 cursor-pointer rounded-l-card px-4 py-3.5 hover:bg-surface-raised/40 peer-focus-visible:ring-2 peer-focus-visible:ring-ring sm:px-5"
      >
        <span className="flex items-center gap-1 text-sm text-muted">
          Total on Cactus
          <ChevronDown className="size-4 transition-transform group-has-checked/total:rotate-180" />
        </span>
        <span className="tabular mt-0.5 block text-lg font-semibold tracking-tight">{usd.format(t.value)}</span>
        <span className={cn("tabular block text-xs font-semibold whitespace-nowrap", t.up ? "text-gain" : "text-loss")}>
          {t.up ? "▲" : "▼"} {Math.abs(t.pct).toFixed(2)}%<span className="ml-1 font-normal text-muted">today</span>
        </span>
      </label>
      <span className="my-3 w-px bg-border" aria-hidden="true" />
      <div className="flex min-w-0 flex-1 items-start justify-between gap-2 px-4 py-3.5 sm:px-5">
        <div className="min-w-0">
          <p className="text-sm text-muted">Buying power</p>
          <p className="tabular mt-0.5 text-lg font-semibold tracking-tight">{usd.format(buyingPower)}</p>
        </div>
        <button
          type="button"
          disabled
          aria-label="Add funds"
          title="Add funds"
          className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-raised text-muted disabled:opacity-60"
        >
          <Plus className="size-4" />
        </button>
      </div>
      <div className="hidden basis-full border-t border-border px-5 pt-4 pb-5 peer-checked:block">
        <p className={cn("tabular mb-3 text-sm font-semibold", t.up ? "text-gain" : "text-loss")}>
          {signed(t.change)} today
        </p>
        <div className="flex h-1.5 overflow-hidden rounded-full bg-surface-raised" aria-hidden="true">
          <span className="bg-navy dark:bg-foreground" style={{ width: `${(t.investedTotal / t.value) * 100}%` }} />
        </div>
        <div className="mt-3 space-y-1">
          <Group title="Investments" dot="bg-navy dark:bg-foreground" total={t.investedTotal} change={t.change} parts={t.invested} />
          <Group title="Cash" dot="bg-border-strong" total={t.cashTotal} parts={t.cash} />
        </div>
        <p className="mt-3 text-xs text-subtle">Club amounts are your even share. Sample data.</p>
      </div>
    </div>
  );
}

/** A summary row (dot, title, subtotal) that opens to a short, quiet list. */
function Group({
  title,
  dot,
  total,
  change,
  parts,
}: {
  title: string;
  dot: string;
  total: number;
  change?: number;
  parts: TotalPart[];
}) {
  return (
    <details className="group/g">
      <summary className="-mx-2 flex cursor-pointer list-none items-center gap-3 rounded-lg px-2 py-2 hover:bg-surface-raised/60 [&::-webkit-details-marker]:hidden">
        <span className={cn("size-2 shrink-0 rounded-full", dot)} />
        <span className="flex-1 text-sm font-medium">{title}</span>
        {change !== undefined && (
          <span className={cn("tabular hidden text-xs sm:inline", change >= 0 ? "text-gain" : "text-loss")}>
            {signed(change)} today
          </span>
        )}
        <span className="tabular text-sm font-semibold">{usd.format(total)}</span>
        <ChevronDown className="size-4 text-subtle transition-transform group-open/g:rotate-180" />
      </summary>
      <ul className="mt-1 mb-2 ml-5 space-y-0.5 border-l border-border pl-3">
        {parts.map((p) => (
          <li key={p.key}>
            <Link
              href={p.href}
              className="-mx-2 flex items-baseline justify-between gap-4 rounded-md px-2 py-1.5 text-sm hover:bg-surface-raised/60"
            >
              <span className="min-w-0 truncate text-muted">{p.label}</span>
              <span className="tabular shrink-0 text-foreground">{usd.format(p.value)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </details>
  );
}
