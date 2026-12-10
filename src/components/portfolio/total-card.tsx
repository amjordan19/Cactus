import Link from "next/link";
import { ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { combinedTotal } from "@/lib/sample-portfolio";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const signed = (n: number) => `${n >= 0 ? "+" : "−"}${usd.format(Math.abs(n))}`;

/**
 * Everything you have: your own account plus your share of each club.
 * Tap to open the breakdown. Uses <details> so it works without JavaScript.
 */
export function TotalCard() {
  const t = combinedTotal();
  return (
    <details className="group rounded-card border border-border bg-surface">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 [&::-webkit-details-marker]:hidden">
        <div className="min-w-0">
          <p className="text-sm text-muted">Total on Cactus</p>
          <div className="mt-0.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="tabular text-2xl font-semibold tracking-tight">{usd.format(t.value)}</span>
            <span className={cn("tabular whitespace-nowrap text-sm font-semibold", t.up ? "text-gain" : "text-loss")}>
              {t.up ? "▲" : "▼"} {signed(t.change)} ({Math.abs(t.pct).toFixed(2)}%)
              <span className="ml-1.5 font-normal text-muted">Today</span>
            </span>
          </div>
        </div>
        <span className="flex shrink-0 items-center gap-1 text-sm font-medium text-muted">
          <span className="hidden sm:inline sm:group-open:hidden">Breakdown</span>
          <span className="hidden sm:group-open:inline">Hide</span>
          <ChevronDown className="size-5 transition-transform group-open:rotate-180" />
        </span>
      </summary>
      <ul className="divide-y divide-border border-t border-border">
        {t.parts.map((p) => {
          const up = p.change >= 0;
          return (
            <li key={p.key}>
              <Link
                href={p.href}
                className="flex items-center justify-between gap-4 px-5 py-3 transition-colors hover:bg-surface-raised/60"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{p.label}</p>
                  <p className="text-xs text-muted">{p.note}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <div className="text-right">
                    <p className="tabular text-sm font-semibold">{usd.format(p.value)}</p>
                    <p className={cn("tabular text-xs", up ? "text-gain" : "text-loss")}>{signed(p.change)} today</p>
                  </div>
                  <ChevronRight className="size-4 text-subtle" />
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="border-t border-border px-5 py-2.5 text-xs text-subtle">
        Includes cash. Club shares are split evenly between members. Sample data.
      </p>
    </details>
  );
}
