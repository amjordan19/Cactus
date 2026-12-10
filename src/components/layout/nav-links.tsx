"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { isActive, primaryNav } from "@/lib/navigation";

/** Vertical nav list for the desktop sidebar. */
export function SidebarNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Primary" className="flex flex-col gap-1">
      {primaryNav.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-surface text-foreground shadow-[0_1px_2px_rgba(11,11,38,0.06)] ring-1 ring-border dark:bg-surface-raised dark:shadow-none"
                : "text-muted hover:bg-surface-hover hover:text-foreground",
            )}
          >
            {active && (
              <span className="absolute top-1/2 -left-4 h-5 w-1 -translate-y-1/2 rounded-r-full bg-brand-green dark:bg-gain" />
            )}
            <Icon
              className={cn(
                "size-[18px] shrink-0",
                active ? "text-accent" : "text-subtle group-hover:text-muted",
              )}
              strokeWidth={2}
            />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Bottom tab bar for phones. */
export function TabBar() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {primaryNav.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors",
                  active ? "text-foreground" : "text-subtle hover:text-muted",
                )}
              >
                {active && (
                  <span className="absolute top-0 h-1 w-6 rounded-b-full bg-brand-green dark:bg-gain" />
                )}
                <Icon
                  className={cn("size-5", active && "text-accent")}
                  strokeWidth={2}
                />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
