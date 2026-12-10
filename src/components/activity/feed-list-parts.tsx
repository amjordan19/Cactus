import { cn } from "@/lib/cn";
import { tradeQuote, type FeedPost } from "@/lib/sample-feed";
import { instruments } from "@/lib/sample-market";
import { Spark } from "@/components/portfolio/sections";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

/** Text with $TICKER tags picked out. */
export function PostText({ text }: { text: string }) {
  return (
    <p className="mt-2 text-[15px] leading-relaxed">
      {text.split(/(\$[A-Z]{1,5}\b)/g).map((part, i) =>
        /^\$[A-Z]+$/.test(part) ? (
          <span key={i} className="font-semibold text-navy dark:text-foreground underline decoration-border-strong underline-offset-2">
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </p>
  );
}

export function TradeCard({ trade }: { trade: NonNullable<FeedPost["trade"]> }) {
  const q = tradeQuote(trade.symbol);
  return (
    <div className="mt-3 flex items-center gap-3 rounded-xl border border-border bg-surface-raised/40 px-4 py-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-navy text-[10px] font-bold text-white dark:bg-foreground dark:text-black">
        {trade.symbol}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">
          {trade.action} {trade.shares} {trade.shares === 1 ? "share" : "shares"} of {trade.symbol}
        </p>
        <p className="truncate text-xs text-muted">{instruments[trade.symbol]?.name}</p>
      </div>
      <Spark values={q.spark} up={q.up} className="hidden h-8 w-16 sm:block" />
      <div className="text-right">
        <p className="tabular text-sm font-semibold">{usd.format(q.price)}</p>
        <p className={cn("tabular text-xs", q.up ? "text-gain" : "text-loss")}>
          {q.up ? "+" : "−"}
          {Math.abs(q.pct).toFixed(2)}% today
        </p>
      </div>
    </div>
  );
}

