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
    return (
      // The logo is zoomed a touch so a logo that is itself a circle fills ours
      // with no sliver of white at its edge; the ring is drawn on top, so it
      // stays an even line on every screen.
      <span className={cn("relative isolate inline-block size-10 shrink-0 overflow-hidden rounded-full bg-white", className)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" className="absolute inset-0 size-full scale-[1.12] object-cover" />
        <span aria-hidden className="absolute inset-0 rounded-full ring-1 ring-black/10 ring-inset dark:ring-white/15" />
      </span>
    );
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
