import { cn } from "@/lib/cn";
import { quote, type Holding } from "@/lib/holdings";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

function Spark({ values, up }: { values: number[]; up: boolean }) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const d = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * 64;
      const y = 22 - ((v - min) / (max - min || 1)) * 20;
      return `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join("");
  return (
    <svg viewBox="0 0 64 24" className="hidden h-6 w-16 shrink-0 sm:block" aria-hidden="true">
      <path
        d={d}
        fill="none"
        stroke={up ? "var(--gain)" : "var(--loss)"}
        strokeWidth="1.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** "What you own": one row per position with value and today's move. */
export function HoldingsList({ holdings }: { holdings: Holding[] }) {
  const rows = holdings.map((h) => ({ h, q: quote(h) }));
  const total = rows.reduce((sum, r) => sum + r.q.value, 0);

  return (
    <section>
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-lg font-semibold tracking-tight">What you own</h2>
        <span className="tabular text-sm text-muted">{usd.format(total)}</span>
      </div>
      <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
        {rows.map(({ h, q }) => {
          const up = q.dayChange >= 0;
          return (
            <li key={h.symbol} className="flex items-center gap-4 px-4 py-4 sm:px-5">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-navy text-[11px] font-bold tracking-wide text-white">
                {h.symbol}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{h.name}</p>
                <p className="tabular text-sm text-muted">
                  {h.shares} {h.shares === 1 ? "share" : "shares"} · {usd.format(q.price)}
                </p>
              </div>
              <Spark values={q.spark} up={up} />
              <div className="text-right">
                <p className="tabular text-sm font-semibold">{usd.format(q.value)}</p>
                <p className={cn("tabular text-sm font-medium", up ? "text-gain" : "text-loss")}>
                  {up ? "+" : "−"}
                  {Math.abs(q.dayPct).toFixed(2)}% today
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
