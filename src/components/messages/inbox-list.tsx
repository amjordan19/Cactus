"use client";

import { Clean } from "@/components/ui/clean";
import Link from "next/link";
import { Users } from "lucide-react";
import { cn } from "@/lib/cn";
import { timeLabel, useLocalData } from "@/lib/local-store";
import { useChats } from "@/lib/chat-server";
import { useMoney } from "@/lib/club-server";
import { useSafety } from "@/lib/safety";
import { initialsOf, toneOf } from "@/lib/tones";

export type InboxRow = { id: string; name: string; kind: "club" | "dm"; unread: number; text: string; time: string; tone: string };

/** Every chat in one list. Your latest message on this device updates the preview. */
export function InboxList({ rows, extra = [] }: { rows: InboxRow[]; extra?: InboxRow[] }) {
  const { chat, proposals } = useLocalData();
  const chats = useChats();
  const money = useMoney();
  const { blocked } = useSafety();
  const latest = new Map<string, (typeof chat)[number]>();
  for (const c of chat) latest.set(c.convId, c);
  // Chats with real people, newest message first.
  const real = chats.dms
    .filter((d) => d.messages.length && !blocked.some((b) => b.id === d.other.id))
    .map((d) => {
      const last = d.messages[d.messages.length - 1];
      const mine = last.sender === chats.me;
      return {
        id: d.other.handle,
        name: d.other.name,
        kind: "dm" as const,
        unread: 0,
        text: `${mine ? "You: " : ""}${last.kind === "post" ? "Shared a post" : last.body}`,
        time: timeLabel(Date.parse(last.at)),
        tone: toneOf(d.other.name),
        order: Date.parse(last.at),
      };
    });
  // Your real clubs' group chats.
  const clubChats = chats.clubs.flatMap((ch) => {
    const club = money.clubs.find((c) => c.id === ch.clubId);
    if (!club || !money.members.some((m) => m.club_id === club.id && m.user_id === money.me && !m.left_at)) return [];
    const last = ch.messages[ch.messages.length - 1];
    const who = last && last.sender === chats.me ? "You: " : last ? `${(chats.names[last.sender ?? ""] ?? "Someone").split(" ")[0]}: ` : "";
    const text = !last
      ? "No messages yet"
      : last.kind === "proposal"
        ? last.body || "New proposal"
        : last.kind === "trade"
          ? last.body
          : `${who}${last.kind === "post" ? "Shared a post" : last.body}`;
    return [
      {
        id: club.slug,
        name: club.name,
        kind: "club" as const,
        unread: 0,
        text,
        time: last ? timeLabel(Date.parse(last.at)) : "",
        tone: "",
        order: last ? Date.parse(last.at) : Date.parse(club.created_at) || 0,
      },
    ];
  });
  const view = [...rows, ...extra.filter((r) => latest.has(r.id) && !real.some((x) => x.id === r.id))]
    .map((r, i) => {
      const l = latest.get(r.id);
      if (!l) return { ...r, order: -i, unread: r.unread };
      const text = l.kind === "msg" ? `You: ${l.text}` : l.kind === "post" ? "You: Shared a post" : proposals.find((p) => p.id === l.proposalId)?.change
            ? "You: Proposed a settings change"
            : "You: Proposed a trade";
      return { ...r, text, time: timeLabel(l.at), order: l.at, unread: 0 };
    })
    .concat(real, clubChats)
    .sort((a, b) => b.order - a.order);

  if (!view.length)
    return (
      <div className="rounded-card border border-dashed border-border px-5 py-10 text-center">
        <p className="text-sm font-semibold">No messages yet</p>
        <p className="mt-1 text-sm text-muted">No chats yet.</p>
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
                "flex size-11 shrink-0 items-center justify-center text-sm font-semibold",
                c.kind === "club" ? "icon-chip rounded-[14px]" : cn("rounded-full", c.tone),
              )}
            >
              {c.kind === "club" ? <Users className="size-5" /> : initialsOf(c.name)}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-3">
                <p className={cn("truncate text-sm", c.unread ? "font-bold" : "font-semibold")}>{c.name}</p>
                <span className="shrink-0 text-xs text-subtle">{c.time}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <p className={cn("truncate text-sm", c.unread ? "text-foreground" : "text-muted")}><Clean text={c.text} /></p>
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
