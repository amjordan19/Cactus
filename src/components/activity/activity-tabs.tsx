import Link from "next/link";
import { cn } from "@/lib/cn";

/** Switch at the top of Activity: your timeline or the social feed. */
export function ActivityTabs({ active }: { active: "activity" | "feed" }) {
  const tabs = [
    { key: "activity", label: "Activity", href: "/activity" },
    { key: "feed", label: "Feed", href: "/activity/feed" },
  ] as const;
  return (
    <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{active === "feed" ? "Feed" : "Activity"}</h1>
      <nav aria-label="Activity or feed" className="inline-flex self-start rounded-full bg-surface-raised p-1">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={t.href}
            aria-current={active === t.key ? "page" : undefined}
            className={cn(
              "rounded-full px-5 py-1.5 text-sm font-semibold transition-colors",
              active === t.key
                ? "bg-surface text-foreground shadow-sm ring-1 ring-border"
                : "text-muted hover:text-foreground",
            )}
          >
            {t.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
