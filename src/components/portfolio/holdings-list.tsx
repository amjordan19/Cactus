import Link from "next/link";
import { cn } from "@/lib/cn";
import { quote, type Holding } from "@/lib/holdings";
import { SectionTitle, Spark } from "./sections";

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

/** "What you own": one row per position with value and today's move. */
export function HoldingsList({ holdings, title = "What you own" }: { holdings: Holding[]; title?: string }) {
  const rows = holdings.map((h) => ({ h, q: quote(h) }));
  const total = rows.reduce((sum, r) => sum + r.q.value, 0);

  return (
    <section>
      <SectionTitle aside={usd.format(total)}>{title}</SectionTitle>
      <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
        {rows.map(({ h, q }) => {
          const up = q.dayChange >= 0;
          return (
            <li key={h.symbol}>
              <Link
                href={`/stocks/${h.symbol}`}
                className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-surface-raised/60"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-navy text-[11px] dark:bg-surface-hover font-bold tracking-wide text-white">
                  {h.symbol}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{h.name}</p>
                  <p className="tabular text-sm text-muted">
                    {h.shares} {h.shares === 1 ? "share" : "shares"} ·{" "}
                    {usd.format(q.price)}
                  </p>
                </div>
                <Spark values={q.spark} up={up} className="hidden sm:block" />
                <div className="text-right">
                  <p className="tabular text-sm font-semibold">
                    {usd.format(q.value)}
                  </p>
                  <p
                    className={cn(
                      "tabular text-sm font-medium",
                      up ? "text-gain" : "text-loss",
                    )}
                  >
                    {up ? "+" : "−"}
                    {Math.abs(q.dayPct).toFixed(2)}% today
                  </p>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
