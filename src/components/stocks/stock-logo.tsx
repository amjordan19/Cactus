import { cn } from "@/lib/cn";
import logos from "@/lib/logos.json";

const all = logos as Record<string, string>;

/** A company's logo in a circle; the ticker in a navy circle when there's no logo (funds, unknown tickers). */
export function StockLogo({ symbol, className }: { symbol: string; className?: string }) {
  const src = all[symbol];
  if (src)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" className={cn("size-10 shrink-0 rounded-full border border-border bg-white object-cover", className)} />;
  return (
    <span
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-full bg-navy text-[10px] font-bold tracking-wide text-white dark:bg-surface-hover",
        className,
      )}
    >
      {symbol.length > 4 ? symbol.slice(0, 4) : symbol}
    </span>
  );
}
