"use client";

import Link from "next/link";
import { Bell } from "lucide-react";
import { useLocalData } from "@/lib/local-store";

/** Bell at the top of the app: opens Notifications, shows how many are new. */
export function NotificationsButton({ count }: { count: number }) {
  const n = useLocalData().seenAt ? 0 : count;
  return (
    <Link
      href="/notifications"
      aria-label={`Notifications, ${n} new`}
      className="relative flex size-10 items-center justify-center rounded-full text-foreground transition-colors hover:bg-surface-raised"
    >
      <Bell className="size-[22px]" />
      {n > 0 && (
        <span className="tabular absolute top-0.5 right-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-loss px-1 text-[10px] font-bold text-white ring-2 ring-background dark:text-black">
          {n}
        </span>
      )}
    </Link>
  );
}
