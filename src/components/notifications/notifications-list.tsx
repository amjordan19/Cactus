"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeftRight, Heart, MessageCircle, Settings2, TrendingUp, Vote } from "lucide-react";
import { cn } from "@/lib/cn";
import { markNotificationsSeen, useLocalData } from "@/lib/local-store";
import type { Notice } from "@/lib/sample-notifications";

const icons = { vote: Vote, setting: Settings2, reply: MessageCircle, like: Heart, trade: ArrowLeftRight, price: TrendingUp };

/** Your notifications. Opening the page marks them seen; new ones stay highlighted until you leave. */
export function NotificationsList({ items, newCount }: { items: Notice[]; newCount: number }) {
  const seen = useLocalData().seenAt;
  const [fresh] = useState(() => (seen ? 0 : newCount));
  useEffect(() => {
    markNotificationsSeen();
  }, []);
  if (!items.length)
    return (
      <p className="rounded-card border border-dashed border-border px-5 py-8 text-center text-sm text-muted">
        Nothing yet. Votes, replies and new followers will show up here.
      </p>
    );
  return (
    <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
      {items.map((n, i) => {
        const Icon = icons[n.kind];
        const isNew = i < fresh;
        return (
          <li key={n.id}>
            <Link href={n.href} className={cn("flex items-start gap-3 px-5 py-3.5 transition-colors hover:bg-surface-raised/60", isNew && "bg-gain/5")}>
              <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-raised text-muted">
                <Icon className="size-4" />
              </span>
              <p className="min-w-0 flex-1 text-sm leading-snug">{n.text}</p>
              <span className="flex shrink-0 items-center gap-1.5 text-xs text-subtle">
                {n.time}
                {isNew && <span className="size-2 rounded-full bg-gain" aria-label="New" />}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
