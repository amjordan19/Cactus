import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";
import { combinedTotal, type TotalPart } from "@/lib/sample-portfolio";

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
      <div className="border-t border-border px-5 pt-4 pb-5">
        <div className="flex h-1.5 overflow-hidden rounded-full bg-surface-raised" aria-hidden="true">
          <span className="bg-navy dark:bg-foreground" style={{ width: `${(t.investedTotal / t.value) * 100}%` }} />
        </div>
        <div className="mt-3 space-y-1">
          <Group title="Investments" dot="bg-navy dark:bg-foreground" total={t.investedTotal} change={t.change} parts={t.invested} />
          <Group title="Cash" dot="bg-border-strong" total={t.cashTotal} parts={t.cash} />
        </div>
        <p className="mt-3 text-xs text-subtle">Club amounts are your even share. Sample data.</p>
      </div>
    </details>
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
