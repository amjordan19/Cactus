import { cn } from "@/lib/cn";

/** Static segmented control. Becomes interactive once proposals have data. */
export function Segmented({
  items,
  active,
}: {
  items: { label: string; count?: number }[];
  active: string;
}) {
  return (
    <div className="inline-flex rounded-lg bg-surface p-1 ring-1 ring-border">
      {items.map(({ label, count }) => (
        <span
          key={label}
          aria-current={label === active ? "true" : undefined}
          className={cn(
            "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium",
            label === active
              ? "bg-surface-raised text-foreground ring-1 ring-border-strong"
              : "text-muted",
          )}
        >
          {label}
          {count !== undefined && (
            <span className="tabular text-xs text-subtle">{count}</span>
          )}
        </span>
      ))}
    </div>
  );
}
