import Link from "next/link";
import { ArrowDownLeft, CheckCircle2, ChevronLeft, SendHorizontal, UserPlus, Vote } from "lucide-react";
import { cn } from "@/lib/cn";
import type { ChatItem } from "@/lib/sample-portfolio";
import type { Conversation } from "@/lib/sample-chats";
import { feed } from "@/lib/sample-feed";
import { PostText, TradeCard } from "@/components/activity/feed-list";
import { ChatVote } from "./chat-vote";

export const avatarTones = ["bg-navy", "bg-[#2f6f4f]", "bg-[#8a3b52]", "bg-[#4f5bd5]", "bg-[#b45309]", "bg-[#0e7490]", "bg-[#6d28d9]"];
const eventIcon = { buy: ArrowDownLeft, join: UserPlus, passed: CheckCircle2, vote: Vote };

/** A feed post shared into a chat, shown as a compact card. */
function SharedPost({ postId }: { postId: string }) {
  const post = feed.find((p) => p.id === postId);
  if (!post) return null;
  return (
    <Link
      href="/activity/feed"
      className="block w-72 max-w-full rounded-2xl border border-border bg-surface p-3.5 text-left shadow-sm transition-colors hover:border-border-strong"
    >
      <p className="text-xs text-muted">
        <span className="font-semibold text-foreground">{post.author}</span> · Feed
      </p>
      <div className="line-clamp-4 text-sm [&>p]:mt-1 [&>p]:text-sm">
        <PostText text={post.text} />
      </div>
      {post.trade && <TradeCard trade={post.trade} />}
    </Link>
  );
}

function Line({ item, c, prev }: { item: ChatItem; c: Conversation; prev?: ChatItem }) {
  if (item.type === "proposal") {
    if (!c.proposal) return null;
    return (
      <li data-chat-event className="flex justify-center py-2">
        <ChatVote p={c.proposal} members={c.members.length} />
      </li>
    );
  }
  if (item.type === "event") {
    const Icon = eventIcon[item.kind];
    const isVote = item.kind === "vote" || item.kind === "passed";
    return (
      <li {...(isVote ? { "data-chat-event": "" } : {})} className="flex justify-center py-1.5">
        <span className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-surface-raised px-3 py-1 text-xs text-muted">
          <Icon className="size-3.5 shrink-0" />
          <span className="truncate">{item.text}</span>
          <span className="text-subtle">· {item.time}</span>
        </span>
      </li>
    );
  }
  const me = item.from === "You";
  const sameAsPrev = (prev?.type === "msg" || prev?.type === "post") && prev.from === item.from;
  const idx = Math.max(0, c.members.indexOf(item.from));
  const bubble = (text: string) => (
    <p
      className={cn(
        "inline-block rounded-2xl px-3.5 py-2 text-left text-[15px] leading-snug",
        me ? "rounded-br-md bg-navy text-white dark:bg-foreground dark:text-black" : "rounded-bl-md bg-surface-raised",
      )}
    >
      {text}
    </p>
  );
  return (
    <li className={cn("flex items-end gap-2", me ? "justify-end" : "justify-start", sameAsPrev ? "pt-0.5" : "pt-3")}>
      {!me && (
        <span
          className={cn(
            "flex size-7 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-white",
            avatarTones[idx % avatarTones.length],
            sameAsPrev && "invisible",
          )}
        >
          {item.from[0]}
        </span>
      )}
      <div className={cn("flex max-w-[78%] flex-col gap-1", me ? "items-end" : "items-start")}>
        {!me && !sameAsPrev && c.kind === "club" && <p className="ml-1 text-xs text-muted">{item.from}</p>}
        {item.type === "post" ? (
          <>
            <SharedPost postId={item.postId} />
            {item.text && bubble(item.text)}
          </>
        ) : (
          bubble(item.text)
        )}
        <p className={cn("text-[11px] text-subtle", me ? "mr-1" : "ml-1")}>{item.time}</p>
      </div>
    </li>
  );
}

/**
 * One conversation, full screen: header with back button, messages that start
 * at the newest (column-reverse scrolls from the bottom without JS), and the
 * message box pinned at the bottom. On desktop the sidebar stays visible.
 */
export function ChatView({ c, clubHref }: { c: Conversation; clubHref?: string }) {
  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-background lg:left-64">
      <header className="border-b border-border bg-background/95 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-3xl items-center gap-3 px-3 sm:px-6">
          <Link href="/messages" aria-label="All messages" className="rounded-full p-2 text-foreground hover:bg-surface-raised">
            <ChevronLeft className="size-6" />
          </Link>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{c.name}</p>
            <p className="truncate text-xs text-muted">
              {c.kind === "club" ? c.members.join(", ") : "Direct message"} · sample
            </p>
          </div>
          {clubHref && (
            <Link href={clubHref} className="shrink-0 rounded-full border border-border px-3 py-1.5 text-xs font-semibold hover:bg-surface-raised">
              View club
            </Link>
          )}
        </div>
      </header>
      <div className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto overscroll-contain">
        <ul className="mx-auto w-full max-w-3xl px-4 py-4 sm:px-6">
          {c.items.map((item, i) => (
            <Line key={i} item={item} c={c} prev={c.items[i - 1]} />
          ))}
        </ul>
      </div>
      <div className="border-t border-border bg-background pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex max-w-3xl items-center gap-2 px-4 py-3 sm:px-6">
          <p className="flex-1 truncate rounded-full bg-surface-raised px-4 py-3 text-sm text-subtle">Message {c.name}</p>
          <button
            type="button"
            disabled
            title="Sending messages comes later"
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-navy text-white opacity-50 dark:bg-foreground dark:text-black"
          >
            <SendHorizontal className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
