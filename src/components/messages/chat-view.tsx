import { Clean } from "@/components/ui/clean";
import Link from "next/link";
import { ArrowDownLeft, CheckCircle2, ChevronLeft, Plus, UserPlus, Vote } from "lucide-react";
import { cn } from "@/lib/cn";
import type { ChatItem } from "@/lib/sample-portfolio";
import { sampleVotes, type Conversation } from "@/lib/sample-chats";
import { Island } from "@/components/islands/island";
import { Bubble, SharedPost } from "./chat-parts";
import { handleFor, photoOf } from "@/lib/people";
// Only real-account chats use it, and the mockup has none, so it needn't be an island.
import { PersonName } from "./person-name";
import { ClubChatTitle } from "./club-chat-title";
import { initialsOf, toneOf } from "@/lib/tones";

const eventIcon = { buy: ArrowDownLeft, join: UserPlus, passed: CheckCircle2, vote: Vote };

function Line({ item, c, prev }: { item: ChatItem; c: Conversation; prev?: ChatItem }) {
  if (item.type === "proposal") {
    const all = sampleVotes(c.id);
    const p = item.ref ? all.find((v) => v.id === item.ref) : all[0];
    if (!p) return null;
    return (
      <li data-chat-event className="flex justify-center py-2">
        <Island name="ChatVote" props={{ p, members: c.members.length }} />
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
          <span className="truncate"><Clean text={item.text} /></span>
          <span className="text-subtle">· {item.time}</span>
        </span>
      </li>
    );
  }
  const me = item.from === "You";
  const sameAsPrev = (prev?.type === "msg" || prev?.type === "post") && prev.from === item.from;
  return (
    <li className={cn("flex items-end gap-2", me ? "justify-end" : "justify-start", sameAsPrev ? "pt-0.5" : "pt-3")}>
      {!me && (
        <Link
          href={`/people/${handleFor(item.from) ?? (c.kind === "dm" ? c.id : "")}`}
          aria-label={`${item.from}'s profile`}
          tabIndex={sameAsPrev ? -1 : undefined}
          className={cn(
            "flex size-7 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold",
            toneOf(item.from),
            sameAsPrev && "invisible",
            !handleFor(item.from) && c.kind !== "dm" && "pointer-events-none",
          )}
        >
          {photoOf(item.from) ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photoOf(item.from)} alt="" className="size-full rounded-full object-cover" />
          ) : (
            initialsOf(item.from)
          )}
        </Link>
      )}
      <div className={cn("flex max-w-[78%] flex-col gap-1", me ? "items-end" : "items-start")}>
        {!me && !sameAsPrev && c.kind === "club" && <p className="ml-1 text-xs text-muted">{item.from}</p>}
        {item.type === "post" ? (
          <>
            <SharedPost postId={item.postId} />
            {item.text && <Bubble me={me} text={item.text} />}
          </>
        ) : (
          <Bubble me={me} text={item.text} />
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
export function ChatView({ c }: { c: Conversation }) {
  const club = c.kind === "club";
  return (
    <div data-conv={c.id} className="fixed inset-0 z-40 flex flex-col bg-background lg:left-64">
      {club && <Island name="ChatRules" props={{ slug: c.id }} />}
      <header className="border-b border-border bg-background/95 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-3xl items-center gap-2 px-3 sm:px-6">
          <Link href="/messages" aria-label="All messages" className="rounded-full p-2 text-foreground hover:bg-surface-raised">
            <ChevronLeft className="size-6" />
          </Link>
          <div className="min-w-0 flex-1">
            {club ? (
              <Link href={`/clubs/${c.id}`} className="block truncate font-semibold hover:underline">
                {c.remote ? <ClubChatTitle slug={c.id} part="name" /> : c.name}
              </Link>
            ) : (
              <Link href={`/people/${c.id}`} className="block truncate font-semibold hover:underline">
                {c.remote ? <PersonName handle={c.id} fallback={c.name} /> : c.name}
              </Link>
            )}
            <p className="truncate text-xs text-muted">{club ? c.remote ? <ClubChatTitle slug={c.id} part="members" /> : c.members.join(", ") : "Direct message"}</p>
          </div>
          {!club && c.remote && <Island name="DeleteChat" props={{ handle: c.id }} />}
          {club && (
            <Link
              href={`/clubs/${c.id}/propose`}
              className="flex shrink-0 items-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs font-semibold hover:bg-surface-raised"
            >
              <Plus className="size-3.5" /> Proposal
            </Link>
          )}
        </div>
      </header>
      <div className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto overscroll-contain">
        {/* Once real messages load, the "Say hi" prompt goes away. */}
        <div className="[&:has([data-live-msgs])_[data-say-hi]]:hidden">
          {!c.items.length && !club && (
            <div className="mx-auto flex max-w-3xl flex-col items-center px-6 pt-10 pb-4 text-center">
              <Link href={`/people/${c.id}`} aria-label={`${c.name}'s profile`} className={cn("flex size-16 items-center justify-center rounded-full text-xl font-semibold", toneOf(c.name))}>{initialsOf(c.name)}</Link>
              <p className="mt-3 font-semibold">{c.remote ? <PersonName handle={c.id} fallback={c.name} /> : c.name}</p>
              <Link href={`/people/${c.id}`} className="text-sm text-muted hover:underline">
                @{c.id} · View profile
              </Link>
              <p data-say-hi={c.remote ? "" : undefined} className="mt-4 max-w-xs text-xs text-subtle">
                {c.remote ? "Say hi." : "Sample person. They can't reply."}
              </p>
            </div>
          )}
          <ul className="mx-auto w-full max-w-3xl px-4 pt-4 pb-2 sm:px-6">
            {c.items.map((item, i) => (
              <Line key={i} item={item} c={c} prev={c.items[i - 1]} />
            ))}
          </ul>
          <Island name="ChatLive" props={{ convId: c.id, members: c.members.length, clubName: club ? c.name : undefined, remote: c.remote }} />
        </div>
      </div>
      <div className="border-t border-border bg-background pb-[env(safe-area-inset-bottom)]">
        <Island name="ChatComposer" props={{ convId: c.id, name: club && c.remote ? "the club" : c.name, remote: club ? undefined : c.remote }} />
      </div>
    </div>
  );
}

