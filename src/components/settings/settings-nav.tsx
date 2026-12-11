"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { settingsGroups } from "@/lib/settings-sections";

/**
 * Settings section list. On desktop it is a sticky side column. On phones it
 * is the whole /settings screen, and hides once a section is open.
 */
export function SettingsNav({ footer }: { footer?: React.ReactNode }) {
  const pathname = usePathname();
  const atIndex = pathname === "/settings";

  return (
    <nav
      aria-label="Settings"
      className={cn(
        "space-y-6 lg:sticky lg:top-10 lg:block lg:self-start",
        !atIndex && "hidden",
      )}
    >
      {settingsGroups.map((group) => (
        <div key={group.label}>
          <p className="mb-2 px-3 text-xs font-medium tracking-wide text-subtle uppercase">
            {group.label}
          </p>
          <ul className="overflow-hidden rounded-card border border-border bg-surface lg:rounded-none lg:border-0 lg:bg-transparent">
            {group.sections.map(({ slug, title, icon: Icon }) => {
              const href = `/settings/${slug}`;
              const active = pathname === href;
              return (
                <li key={slug} className="border-b border-border last:border-0 lg:border-0">
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors lg:rounded-lg lg:px-3 lg:py-2",
                      active
                        ? "bg-surface-raised text-foreground"
                        : "text-muted hover:bg-surface-hover/60 hover:text-foreground",
                    )}
                  >
                    <Icon
                      className={cn(
                        "size-4 shrink-0",
                        active ? "text-accent" : "text-subtle",
                      )}
                    />
                    <span className="flex-1">{title}</span>
                    <ChevronRight className="size-4 text-subtle lg:hidden" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      {footer}
    </nav>
  );
}
