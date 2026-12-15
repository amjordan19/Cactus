import { Minus, TrendingDown, TrendingUp } from "lucide-react";
import { cn } from "@/lib/cn";
import type { Sentiment } from "@/lib/sample-feed";

/* Small Social pieces: bullish / bearish takes and percent badges. */

/** A signed percent with a real minus sign, e.g. "+3.12%". */
export const signedPct = (pct: number, digits = 2) => `${pct >= 0 ? "+" : "−"}${Math.abs(pct).toFixed(digits)}%`;

/** A filled green or red badge with a percent change. */
export function PctBadge({ pct, className }: { pct: number; className?: string }) {
  return (
    <span
      className={cn(
        "tabular inline-block rounded-md px-1.5 py-0.5 text-xs font-semibold text-white dark:text-black",
        pct >= 0 ? "bg-gain" : "bg-loss",
        className,
      )}
    >
      {signedPct(pct)}
    </span>
  );
}

const sentiments: Record<Sentiment, { label: string; Icon: typeof TrendingUp; tone: string }> = {
  bull: { label: "Bullish", Icon: TrendingUp, tone: "bg-gain/12 text-gain" },
  bear: { label: "Bearish", Icon: TrendingDown, tone: "bg-loss/12 text-loss" },
  neutral: { label: "Neutral", Icon: Minus, tone: "bg-surface-raised text-muted" },
};
export const sentimentLabel = (s: Sentiment) => sentiments[s].label;

/** Bullish / Bearish / Neutral as a small pill. */
export function SentimentPill({ sentiment, className }: { sentiment?: Sentiment; className?: string }) {
  if (!sentiment) return null;
  const { label, Icon, tone } = sentiments[sentiment];
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold", tone, className)}>
      <Icon className="size-3.5" /> {label}
    </span>
  );
}

/** Picks bullish, bearish or neutral when writing a post. */
export function SentimentPicker({ value, onChange }: { value?: Sentiment; onChange: (s?: Sentiment) => void }) {
  return (
    <div role="radiogroup" aria-label="Your take" className="grid grid-cols-3 gap-2">
      {(Object.keys(sentiments) as Sentiment[]).map((s) => {
        const { label, Icon } = sentiments[s];
        const on = value === s;
        return (
          <button
            key={s}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(on ? undefined : s)}
            className={cn(
              "flex items-center justify-center gap-1.5 rounded-full border py-2 text-sm font-semibold transition-colors",
              !on && "border-border text-muted hover:bg-surface-raised hover:text-foreground",
              on && s === "bull" && "border-gain bg-gain/10 text-gain",
              on && s === "bear" && "border-loss bg-loss/10 text-loss",
              on && s === "neutral" && "border-border-strong bg-surface-raised text-foreground",
            )}
          >
            <Icon className="size-4" /> {label}
          </button>
        );
      })}
    </div>
  );
}

/** The side that's ahead and its share, e.g. "67% bearish"; null when nobody has picked a side. */
export function moodLabel(bull: number, bear: number) {
  const takes = bull + bear;
  if (!takes) return null;
  const bullish = bull >= bear;
  return { bullish, text: `${Math.round(((bullish ? bull : bear) / takes) * 100)}% ${bullish ? "bullish" : "bearish"}` };
}
