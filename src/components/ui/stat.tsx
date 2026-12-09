import { cn } from "@/lib/cn";

export function Stat({
  label,
  value,
  change,
  trend,
  className,
}: {
  label: string;
  value: string;
  change?: string;
  trend?: "up" | "down" | "flat";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-card border border-border bg-surface p-4 sm:p-5",
        className,
      )}
    >
      <p className="text-xs font-medium tracking-wide text-subtle uppercase">
        {label}
      </p>
      <p className="tabular mt-2 text-2xl font-semibold tracking-tight">
        {value}
      </p>
      {change && (
        <p
          className={cn(
            "tabular mt-1 text-sm font-medium",
            trend === "up" && "text-gain",
            trend === "down" && "text-loss",
            (!trend || trend === "flat") && "text-muted",
          )}
        >
          {change}
        </p>
      )}
    </div>
  );
}
