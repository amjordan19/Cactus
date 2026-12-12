import Link from "next/link";
import { StockLogo } from "@/components/stocks/stock-logo";
import { cn } from "@/lib/cn";
import { Spark } from "@/components/portfolio/sections";
import type { BoardRow } from "@/lib/market-board";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

/** Stocks with price, today's move and a small line. Each opens its stock page. */
export function StockRows({ rows }: { rows: BoardRow[] }) {
  return (
    <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
      {rows.map((r) => {
        const up = r.changePct >= 0;
        return (
          <li key={r.symbol}>
            <Link href={`/stocks/${r.symbol}`} className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-surface-raised/60">
              <StockLogo symbol={r.symbol} className="size-9" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{r.symbol}</p>
                <p className="truncate text-xs text-muted">{r.name}</p>
              </div>
              <Spark values={r.spark} up={up} />
              <div className="w-[84px] text-right">
                <p className="tabular text-sm font-semibold">{usd.format(r.price)}</p>
                <span
                  className={cn(
                    "tabular mt-0.5 inline-block rounded-md px-1.5 py-0.5 text-xs font-semibold text-white dark:text-black",
                    up ? "bg-gain" : "bg-loss",
                  )}
                >
                  {up ? "+" : "−"}
                  {Math.abs(r.changePct).toFixed(2)}%
                </span>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
