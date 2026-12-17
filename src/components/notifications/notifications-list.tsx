"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { ArrowLeftRight, CheckCircle2, Heart, Landmark, MessageCircle, Settings2, TrendingUp, Vote } from "lucide-react";
import { cn } from "@/lib/cn";
import { markNotificationsSeen, useLocalData } from "@/lib/local-store";
import { money } from "@/lib/club-server";
import { readAll, useNotifications, useNotificationsReady } from "@/lib/notifications-server";
import { Clean } from "@/components/ui/clean";
import type { Notice } from "@/lib/sample-notifications";

const icons = {
  vote: Vote,
  setting: Settings2,
  reply: MessageCircle,
  like: Heart,
  trade: ArrowLeftRight,
  price: TrendingUp,
  result: CheckCircle2,
  order: ArrowLeftRight,
  money: Landmark,
  chat: MessageCircle,
};

type Item = { id: string; kind: keyof typeof icons; text: string; href: string; time: string; isNew: boolean };

/** True when signed in to the server (read after hydration). */
export function useLive() {
  return useSyncExternalStore(
    () => () => {},
    () => money.live(),
    () => false,
  );
}

/** "Just now", "12 min", "3 hr", "Dec 14". */
function ago(at: number) {
  const m = Math.floor((Date.now() - at) / 60_000);
  if (m < 1) return "Just now";
  if (m < 60) return `${m} min`;
  if (m < 24 * 60) return `${Math.floor(m / 60)} hr`;
  return new Date(at).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** Your notifications. Opening the page marks them seen; new ones stay highlighted until you leave. */
export function NotificationsList({ items, newCount }: { items: Notice[]; newCount: number }) {
  const live = useLive();
  const server = useNotifications();
  const ready = useNotificationsReady();
  const seen = useLocalData().seenAt;
  const [fresh] = useState(() => (seen ? 0 : newCount));
  // Unread when you opened the page: stays highlighted until you leave.
  const [unread, setUnread] = useState<Set<string> | null>(null);
  useEffect(() => {
    markNotificationsSeen();
  }, []);
  useEffect(() => {
    if (!live || !ready || unread) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setUnread(new Set(server.filter((n) => !n.read).map((n) => n.id)));
    void readAll();
  }, [live, ready, server, unread]);

  const list: Item[] = live
    ? server.map((n) => ({ id: n.id, kind: n.kind, text: n.text, href: n.href, time: ago(n.at), isNew: !!unread?.has(n.id) }))
    : items.map((n, i) => ({ ...n, isNew: i < fresh }));

  if (live && !ready) return <div className="h-40 animate-pulse rounded-card bg-surface-raised" />;
  if (!list.length)
    return (
      <p className="rounded-card border border-dashed border-border px-5 py-8 text-center text-sm text-muted">
        Nothing yet. Votes, orders and chat messages will show up here.
      </p>
    );
  return (
    <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
      {list.map((n) => {
        const Icon = icons[n.kind] ?? Vote;
        return (
          <li key={n.id}>
            <Link href={n.href} className={cn("flex items-start gap-3 px-5 py-3.5 transition-colors hover:bg-surface-raised/60", n.isNew && "bg-gain/5")}>
              <span className="icon-chip mt-0.5 size-8 rounded-[10px]">
                <Icon className="size-4" strokeWidth={1.75} />
              </span>
              <p className="min-w-0 flex-1 text-sm leading-snug">
                <Clean text={n.text} />
              </p>
              <span className="flex shrink-0 items-center gap-1.5 text-xs text-subtle">
                {n.time}
                {n.isNew && <span className="size-2 rounded-full bg-gain" aria-label="New" />}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
