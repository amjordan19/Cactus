import { findInCatalog } from "@/lib/catalog";
import Link from "next/link";
import { stockSymbols } from "@/lib/sample-stocks";
import { cn } from "@/lib/cn";
import { tradeQuote, type FeedPost } from "@/lib/sample-feed";
import { instruments } from "@/lib/sample-market";
import { Spark } from "@/components/portfolio/sections";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

const tag = "font-semibold text-navy underline decoration-border-strong underline-offset-2 hover:decoration-navy dark:text-foreground";

/** Text with $TICKER tags picked out; tags link to stock pages. */
export function PostText({ text, links = true }: { text: string; links?: boolean }) {
  return (
    <p className="mt-2 text-[15px] leading-relaxed">
      {text.split(/(\$[A-Z]{1,5}\b)/g).map((part, i) =>
        /^\$[A-Z]+$/.test(part) ? (
          links && stockSymbols.includes(part.slice(1)) ? (
            <Link key={i} href={`/stocks/${part.slice(1)}`} className={tag}>
              {part}
            </Link>
          ) : (
            <span key={i} className={tag}>
              {part}
            </span>
          )
        ) : (
          part
        ),
      )}
    </p>
  );
}

export function TradeCard({ trade, link = true }: { trade: NonNullable<FeedPost["trade"]>; link?: boolean }) {
  const q = tradeQuote(trade.symbol);
  const Box = link ? Link : "div";
  return (
    <Box
      href={`/stocks/${trade.symbol}`}
      className="mt-3 flex items-center gap-3 rounded-xl border border-border bg-surface-raised/40 px-4 py-3 transition-colors hover:border-border-strong"
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-navy text-[10px] font-bold text-white dark:bg-foreground dark:text-black">
        {trade.symbol}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">
          {trade.action} {trade.shares} {trade.shares === 1 ? "share" : "shares"} of {trade.symbol}
        </p>
        <p className="truncate text-xs text-muted">{instruments[trade.symbol]?.name ?? findInCatalog(trade.symbol)?.name}</p>
      </div>
      <Spark values={q.spark} up={q.up} className="hidden h-8 w-16 sm:block" />
      <div className="text-right">
        <p className="tabular text-sm font-semibold">{usd.format(q.price)}</p>
        <p className={cn("tabular text-xs", q.up ? "text-gain" : "text-loss")}>
          {q.up ? "+" : "−"}
          {Math.abs(q.pct).toFixed(2)}% today
        </p>
      </div>
    </Box>
  );
}


/** A stock attached to a post: name, price, today's move and a small line. */
export function StockCard({ symbol }: { symbol: string }) {
  const q = tradeQuote(symbol);
  const name = instruments[symbol]?.name ?? findInCatalog(symbol)?.name ?? symbol;
  return (
    <Link
      href={`/stocks/${symbol}`}
      className="mt-3 flex items-center gap-3 rounded-xl border border-border bg-surface-raised/40 px-4 py-3 transition-colors hover:border-border-strong"
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-navy text-[10px] font-bold text-white dark:bg-foreground dark:text-black">
        {symbol}
      </span>
      <p className="min-w-0 flex-1 truncate text-sm font-semibold">{name}</p>
      <Spark values={q.spark} up={q.up} className="h-8 w-16" />
      <div className="text-right">
        <p className="tabular text-sm font-semibold">{usd.format(q.price)}</p>
        <p className={cn("tabular text-xs", q.up ? "text-gain" : "text-loss")}>
          {q.up ? "+" : "−"}
          {Math.abs(q.pct).toFixed(2)}%
        </p>
      </div>
    </Link>
  );
}
