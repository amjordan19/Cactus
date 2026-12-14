"use client";

import { Check, Plus } from "lucide-react";
import { cn } from "@/lib/cn";
import { toggleTickerFollow, useLocalData } from "@/lib/local-store";

/** Follow a ticker on Social: posts about it show in your Following feed. */
export function FollowTicker({ symbol, className }: { symbol: string; className?: string }) {
  const on = (useLocalData().tickerFollows ?? []).includes(symbol);
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => toggleTickerFollow(symbol)}
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full px-3.5 py-1.5 text-sm font-semibold transition",
        on ? "border border-border text-foreground hover:bg-surface-raised" : "bg-accent text-accent-foreground hover:brightness-110",
        className,
      )}
    >
      {on ? <Check className="size-4" /> : <Plus className="size-4" />}
      {on ? `Following $${symbol}` : `Follow $${symbol}`}
    </button>
  );
}
