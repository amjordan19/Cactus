import { ArrowDownLeft, CheckCircle2, SendHorizontal, UserPlus, Vote } from "lucide-react";
import { cn } from "@/lib/cn";
import type { Club, ChatItem } from "@/lib/sample-portfolio";
import { ChatVote } from "./chat-vote";

const tones = ["bg-navy", "bg-[#2f6f4f]", "bg-[#8a3b52]", "bg-[#4f5bd5]", "bg-[#b45309]", "bg-[#0e7490]", "bg-[#6d28d9]"];
const eventIcon = { buy: ArrowDownLeft, join: UserPlus, passed: CheckCircle2, vote: Vote };

function Line({ item, club, prev }: { item: ChatItem; club: Club; prev?: ChatItem }) {
  if (item.type === "proposal") {
    if (!club.proposal) return null;
    return (
      <li data-chat-event className="flex justify-center py-2">
        <ChatVote p={club.proposal} members={club.members.length} />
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
  const sameAsPrev = prev?.type === "msg" && prev.from === item.from;
  const idx = Math.max(0, club.members.indexOf(item.from));
  return (
    <li className={cn("flex items-end gap-2", me ? "justify-end" : "justify-start", sameAsPrev ? "pt-0.5" : "pt-3")}>
      {!me && (
        <span
          className={cn(
            "flex size-7 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-white",
            tones[idx % tones.length],
            sameAsPrev && "invisible",
          )}
        >
          {item.from[0]}
        </span>
      )}
      <div className={cn("max-w-[78%]", me && "text-right")}>
        {!me && !sameAsPrev && <p className="mb-0.5 ml-1 text-xs text-muted">{item.from}</p>}
        <p
          className={cn(
            "inline-block rounded-2xl px-3.5 py-2 text-left text-[15px] leading-snug",
            me ? "rounded-br-md bg-navy text-white dark:bg-foreground dark:text-black" : "rounded-bl-md bg-surface-raised",
          )}
        >
          {item.text}
        </p>
        <p className={cn("mt-0.5 text-[11px] text-subtle", me ? "mr-1" : "ml-1")}>{item.time}</p>
      </div>
    </li>
  );
}

/** A club's group chat, with proposals, votes and trades posted in line. */
export function ClubChat({ club }: { club: Club }) {
  return (
    <div className="mx-auto flex max-w-2xl flex-col rounded-card border border-border bg-surface">
      <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3.5">
        <div className="min-w-0">
          <p className="truncate font-semibold">{club.name}</p>
          <p className="truncate text-xs text-muted">{club.members.join(", ")}</p>
        </div>
      </div>
      <ul className="px-4 py-4 sm:px-5">
        {club.chat.map((item, i) => (
          <Line key={i} item={item} club={club} prev={club.chat[i - 1]} />
        ))}
      </ul>
      <div className="flex items-center gap-2 border-t border-border px-4 py-3">
        <p className="flex-1 rounded-full bg-surface-raised px-4 py-2.5 text-sm text-subtle">Message {club.name}</p>
        <button
          type="button"
          disabled
          title="Sending messages comes later"
          className="flex size-10 items-center justify-center rounded-full bg-navy text-white opacity-50 dark:bg-foreground dark:text-black"
        >
          <SendHorizontal className="size-4" />
        </button>
      </div>
    </div>
  );
}
