import { cn } from "@/lib/cn";
import logos from "@/lib/logos.json";
import { toneOf } from "@/lib/tones";

const all = logos as Record<string, string>;

/**
 * A company's logo in a circle with a thin ring. With no logo (funds, unknown
 * tickers) the ticker sits on a soft tint picked from the ticker itself.
 */
export function StockLogo({ symbol, className }: { symbol: string; className?: string }) {
  const src = all[symbol];
  if (src)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" className={cn("size-10 shrink-0 rounded-full border border-border bg-white object-cover", className)} />;
  const text = symbol.length > 4 ? symbol.slice(0, 4) : symbol;
  return (
    <span
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-full font-bold tracking-tight",
        // A text size passed in className wins; otherwise longer tickers get smaller letters.
        !/\btext-\[/.test(className ?? "") && (text.length > 3 ? "text-[9px]" : text.length > 2 ? "text-[10px]" : "text-xs"),
        toneOf(symbol),
        className,
      )}
    >
      {text}
    </span>
  );
}
