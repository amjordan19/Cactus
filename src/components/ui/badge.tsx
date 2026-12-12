import { cn } from "@/lib/cn";

type Tone = "neutral" | "gain" | "loss" | "warning" | "info";

const tones: Record<Tone, string> = {
  neutral: "bg-surface-raised text-muted ring-border",
  gain: "bg-gain/10 text-gain ring-gain/25",
  loss: "bg-loss/10 text-loss ring-loss/25",
  warning: "bg-warning/10 text-warning ring-warning/25",
  info: "bg-info/10 text-info ring-info/25",
};

export function Badge({
  tone = "neutral",
  dot,
  className,
  children,
}: {
  tone?: Tone;
  dot?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
        tones[tone],
        className,
      )}
    >
      {dot && <span className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}
