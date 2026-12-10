import Link from "next/link";
import { cn } from "@/lib/cn";

/** A pill switch between sibling pages, e.g. Activity / Feed or Overview / Chat. */
export function SegmentedTabs({
  tabs,
  active,
  label,
}: {
  tabs: { key: string; label: string; href: string }[];
  active: string;
  label: string;
}) {
  return (
    <nav aria-label={label} className="inline-flex self-start rounded-full bg-surface-raised p-1">
      {tabs.map((t) => (
        <Link
          key={t.key}
          href={t.href}
          aria-current={active === t.key ? "page" : undefined}
          className={cn(
            "rounded-full px-5 py-1.5 text-sm font-semibold transition-colors",
            active === t.key ? "bg-surface text-foreground shadow-sm ring-1 ring-border" : "text-muted hover:text-foreground",
          )}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
