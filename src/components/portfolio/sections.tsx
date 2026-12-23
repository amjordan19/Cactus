import Link from "next/link";
import { StockLogo } from "@/components/stocks/stock-logo";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Plus,
  UserPlus,
  Vote,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/cn";
import type { ActivityItem, WatchItem } from "@/lib/sample-portfolio";
import { Button } from "@/components/ui/button";

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

export function SectionTitle({
  children,
  aside,
}: {
  children: React.ReactNode;
  aside?: React.ReactNode;
}) {
  return (
    <div className="mb-3 flex items-baseline justify-between">
      <h2 className="text-lg font-semibold tracking-tight">{children}</h2>
      {aside && <span className="tabular text-sm text-muted">{aside}</span>}
    </div>
  );
}

export function Spark({
  values: raw,
  up,
  className,
  fill = false,
}: {
  values: number[];
  up: boolean;
  className?: string;
  /** Fill the parent box (which sets the size) instead of the default 64x24. */
  fill?: boolean;
}) {
  // Short or broken data (a club made a minute ago) still draws a flat line
  // across the box, never NaN coordinates.
  const finite = raw.filter(Number.isFinite);
  const values = finite.length >= 2 ? finite : [finite[0] ?? 0, finite[0] ?? 0];
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  // Never stretch a few cents (or rounding) to full height: the line spans at
  // least 0.2% of the value, centered, so a quiet day looks quiet.
  const span = Math.max(hi - lo, Math.abs(hi) * 0.002) || 1;
  const min = (lo + hi) / 2 - span / 2;
  const d = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * 64;
      const y = 22 - ((v - min) / span) * 20;
      return `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join("");
  return (
    <svg
      viewBox="0 0 64 24"
      preserveAspectRatio="none"
      className={cn(fill ? "block size-full" : "h-6 w-16 shrink-0", className)}
      aria-hidden="true"
    >
      <path
        d={d}
        fill="none"
        stroke={up ? "var(--gain)" : "var(--loss)"}
        strokeWidth="1.75"
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/** Cash available to trade, with the usual deposit action. */
export function BuyingPower({
  label = "Buying power",
  amount,
}: {
  label?: string;
  amount: number;
}) {
  return (
    <div className="flex items-center justify-between rounded-card border border-border bg-surface px-5 py-4">
      <div className="flex items-center gap-3">
        <span className="icon-chip size-10 rounded-xl">
          <Wallet className="size-[18px]" strokeWidth={1.75} />
        </span>
        <div>
          <p className="text-sm text-muted">{label}</p>
          <p className="tabular text-lg font-semibold tracking-tight">
            {usd.format(amount)}
          </p>
        </div>
      </div>
      <Button variant="secondary" size="sm" disabled>
        <Plus className="size-4" />
        <span className="sm:hidden">Add</span>
        <span className="hidden sm:inline">Add funds</span>
      </Button>
    </div>
  );
}

/** Tickers you follow, Robinhood-style: sparkline and a colored change pill. */
export function Watchlist({ items, live }: { items: WatchItem[]; live?: string }) {
  return (
    <section>
      <SectionTitle aside={live ?? "Sample data"}>Watchlist</SectionTitle>
      <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
        {items.map((w) => {
          const up = w.changePct >= 0;
          return (
            <li key={w.symbol}>
              <Link
                href={`/stocks/${w.symbol}`}
                className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-surface-raised/60"
              >
                <StockLogo symbol={w.symbol} className="size-9" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{w.symbol}</p>
                  <p className="truncate text-xs text-muted">{w.name}</p>
                </div>
                <Spark values={w.spark} up={up} />
                <div className="w-[84px] text-right">
                  <p className="tabular text-sm font-semibold">
                    {usd.format(w.price)}
                  </p>
                  <span
                    className={cn(
                      "tabular mt-0.5 inline-block rounded-md px-1.5 py-0.5 text-xs font-semibold text-white dark:text-black",
                      up ? "bg-gain" : "bg-loss",
                    )}
                  >
                    {up ? "+" : "−"}
                    {Math.abs(w.changePct).toFixed(2)}%
                  </span>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const activityIcon: Record<ActivityItem["kind"], LucideIcon> = {
  buy: ArrowDownLeft,
  sell: ArrowUpRight,
  move: ArrowLeftRight,
  deposit: Wallet,
  vote: Vote,
  join: UserPlus,
};

export function ActivityList({
  items,
  title = "Recent activity",
}: {
  items: ActivityItem[];
  title?: string;
}) {
  return (
    <section>
      <SectionTitle>{title}</SectionTitle>
      <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
        {items.map((a, i) => {
          const Icon = activityIcon[a.kind];
          return (
            <li key={i} className="flex items-center gap-3 px-5 py-3.5">
              <span className="icon-chip size-9 rounded-xl">
                <Icon className="size-4" strokeWidth={1.75} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{a.title}</p>
                <p className="truncate text-xs text-muted">{a.detail}</p>
              </div>
              {a.amount && (
                <p
                  className={cn(
                    "tabular text-sm font-medium whitespace-nowrap",
                    a.amount.startsWith("+") ? "text-gain" : "text-foreground",
                  )}
                >
                  {a.amount}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
