"use client";

import Link from "next/link";
import { Users } from "lucide-react";
import { cn } from "@/lib/cn";
import { timeLabel, useLocalData } from "@/lib/local-store";

export type InboxRow = { id: string; name: string; kind: "club" | "dm"; unread: number; text: string; time: string; tone: string };

/** Every chat in one list. Your latest message on this device updates the preview. */
export function InboxList({ rows, extra = [] }: { rows: InboxRow[]; extra?: InboxRow[] }) {
  const { chat, proposals } = useLocalData();
  const latest = new Map<string, (typeof chat)[number]>();
  for (const c of chat) latest.set(c.convId, c);
  const view = [...rows, ...extra.filter((r) => latest.has(r.id))]
    .map((r, i) => {
      const l = latest.get(r.id);
      if (!l) return { ...r, order: -i, unread: r.unread };
      const text = l.kind === "msg" ? `You: ${l.text}` : l.kind === "post" ? "You: Shared a post" : proposals.find((p) => p.id === l.proposalId)?.change
            ? "You: Proposed a settings change"
            : "You: Proposed a trade";
      return { ...r, text, time: timeLabel(l.at), order: l.at, unread: 0 };
    })
    .sort((a, b) => b.order - a.order);

  if (!view.length)
    return (
      <div className="rounded-card border border-dashed border-border px-5 py-10 text-center">
        <p className="text-sm font-semibold">No messages yet</p>
        <p className="mt-1 text-sm text-muted">Start a chat with someone, or make a club to get a group chat.</p>
        <Link href="/messages/new" className="mt-4 inline-flex rounded-full bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground">
          New message
        </Link>
      </div>
    );
  return (
    <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
      {view.map((c) => (
        <li key={c.id}>
          <Link href={`/messages/${c.id}`} className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-surface-raised/60 sm:px-5">
            <span
              className={cn(
                "flex size-11 shrink-0 items-center justify-center text-sm font-semibold text-white",
                c.kind === "club" ? "rounded-xl bg-navy dark:bg-surface-hover" : cn("rounded-full", c.tone),
              )}
            >
              {c.kind === "club" ? <Users className="size-5" /> : c.name[0]}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-3">
                <p className={cn("truncate text-sm", c.unread ? "font-bold" : "font-semibold")}>{c.name}</p>
                <span className="shrink-0 text-xs text-subtle">{c.time}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <p className={cn("truncate text-sm", c.unread ? "text-foreground" : "text-muted")}>{c.text}</p>
                {c.unread > 0 && (
                  <span className="tabular flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-loss px-1.5 text-[11px] font-bold text-white dark:text-black">
                    {c.unread}
                  </span>
                )}
              </div>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
