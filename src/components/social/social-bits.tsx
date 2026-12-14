import { Minus, TrendingDown, TrendingUp } from "lucide-react";
import { cn } from "@/lib/cn";
import type { Sentiment } from "@/lib/sample-feed";

/* Small Social pieces: bullish / bearish takes, percent badges and the post page's chart. */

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

/** A small line chart that fills its box, green or red. */
export function MiniLine({ values, up, mark, className }: { values: number[]; up: boolean; mark?: number; className?: string }) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const pts = values.map((v, i) => [(i / (values.length - 1)) * 100, 38 - ((v - min) / (max - min || 1)) * 34] as const);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(2)},${y.toFixed(2)}`).join("");
  const color = up ? "var(--gain)" : "var(--loss)";
  const id = `ml-${up ? "u" : "d"}`;
  const m = mark !== undefined ? pts[mark] : undefined;
  return (
    <div className={cn("relative", className)}>
    <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="block size-full" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.22" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line}L100,40L0,40Z`} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="1.6" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      {m && <line x1={m[0]} x2={m[0]} y1="0" y2="40" stroke="var(--border-strong)" strokeWidth="1" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />}
    </svg>
    {/* The post's moment, drawn outside the stretched SVG so the dot stays round. */}
    {m && (
      <span
        className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface"
        style={{ left: `${m[0]}%`, top: `${(m[1] / 40) * 100}%`, background: color }}
      />
    )}
    </div>
  );
}
