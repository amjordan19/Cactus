"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import logos from "@/lib/logos.json";
import { toneOf } from "@/lib/tones";

const all = logos as Record<string, string>;

/** Logos that failed to load this visit, so lists don't ask again. */
const missing = new Set<string>();

/**
 * A company's logo in a circle with a thin ring. Stocks without a saved logo
 * load theirs from the server (/api/logo). While it loads, or when there is
 * none (most funds), the ticker sits on a soft tint picked from the ticker.
 */
export function StockLogo({ symbol, className }: { symbol: string; className?: string }) {
  const saved = all[symbol];
  const [state, setState] = useState<"loading" | "ok" | "none">(missing.has(symbol) ? "none" : "loading");
  const src = saved ?? (/^[A-Z]{1,5}$/.test(symbol) && state !== "none" ? `/api/logo/${symbol}` : undefined);
  if (src && (saved || state === "ok"))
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
  const failed = () => {
    missing.add(symbol);
    setState("none");
  };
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
      {src && (
        // Loads out of sight; the logo replaces the ticker once it arrives.
        // The ref catches a logo that finished before the page came alive.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          hidden
          ref={(img) => {
            if (img?.complete) {
              if (img.naturalWidth) setState("ok");
              else failed();
            }
          }}
          onLoad={() => setState("ok")}
          onError={failed}
        />
      )}
    </span>
  );
}
