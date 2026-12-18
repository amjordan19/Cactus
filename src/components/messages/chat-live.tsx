"use client";

import { Clean } from "@/components/ui/clean";
import { deleteChat, timeLabel, useLocalData } from "@/lib/local-store";
import { clubChatOf, deleteMessage, dmWith, useChats } from "@/lib/chat-server";
import { useMoney } from "@/lib/club-server";
import { useBooks } from "@/lib/books";
import { ArrowLeftRight } from "lucide-react";
import { useEffect } from "react";
import { readChat } from "@/lib/notifications-server";
import { serverPost, useSocial } from "@/lib/social-server";
import Link from "next/link";
import { PostText } from "@/components/activity/feed-list-parts";
import { Bubble, SharedPost, TheirLine } from "./chat-parts";
import { MyDeletableLine } from "./my-deletable-line";
import { ChatVote } from "./chat-vote";

/** A Social post saved on the server, shared into a chat. */
function ServerSharedPost({ postId }: { postId: string }) {
  const post = serverPost(useSocial(), postId);
  if (!post) return <p className="rounded-2xl border border-border px-3.5 py-2 text-xs text-muted">Shared a post that&apos;s no longer available</p>;
  return (
    <Link
      href={`/social/post/${postId}`}
      className="block w-72 max-w-full rounded-2xl border border-border bg-surface p-3.5 text-left shadow-sm transition-colors hover:border-border-strong"
    >
      <p className="text-xs text-muted">
        <span className="font-semibold text-foreground">{post.author}</span> · Social
      </p>
      <div className="line-clamp-4 text-sm [&>p]:mt-1 [&>p]:text-sm">
        <PostText text={post.text} links={false} />
      </div>
    </Link>
  );
}

/** Deletes a server message; a failure shows the app's error notice. */
async function removeServer(id: string) {
  const error = await deleteMessage(id);
  if (error) window.dispatchEvent(new CustomEvent("cactus-error", { detail: "Couldn't delete that message. Try again." }));
}

/**
 * What's in this chat beyond the sample lines: with a real person, every
 * message from the server (both of you); otherwise what you added on this
 * device (messages, shared posts, proposals).
 */
export function ChatLive({ convId, members, clubName, remote }: { convId: string; members: number; clubName?: string; remote?: boolean }) {
  const data = useLocalData();
  const chats = useChats();
  const money = useMoney();
  const books = useBooks();
  // Reading a chat clears its notification (again as new messages come in).
  useEffect(() => {
    if (remote && chats.me) void readChat(`/messages/${convId}`);
  }, [remote, convId, chats]);
  if (remote && clubName && chats.me) {
    const chat = clubChatOf(chats, money.clubs.find((c) => c.slug === convId)?.id);
    if (!chat?.messages.length) return null;
    return (
      <ul className="mx-auto w-full max-w-3xl px-4 pb-4 sm:px-6">
        {chat.messages.map((m, i) => {
          const time = timeLabel(Date.parse(m.at));
          if (m.kind === "proposal" && m.proposal_id) {
            const p = data.proposals.find((x) => x.id === m.proposal_id);
            if (!p) return null;
            return (
              <li key={m.id} data-chat-event className="flex justify-center py-2">
                <ChatVote p={{ ...p, proposer: p.proposer ?? "Someone", club: clubName }} members={books.get(convId)?.members.length ?? members} slug={p.club} />
              </li>
            );
          }
          if (m.kind === "trade")
            return (
              <li key={m.id} className="flex justify-center py-1.5">
                <span className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-surface-raised px-3 py-1 text-xs text-muted">
                  <ArrowLeftRight className="size-3.5 shrink-0" />
                  <span className="truncate"><Clean text={m.body} /></span>
                  <span className="text-subtle">· {time}</span>
                </span>
              </li>
            );
          const body = (
            <>
              {m.kind === "post" && m.post_id && <ServerSharedPost postId={m.post_id} />}
              {m.body && <Bubble me={m.sender === chats.me} text={m.body} />}
            </>
          );
          if (m.sender === chats.me)
            return (
              <MyDeletableLine key={m.id} time={time} onDelete={() => removeServer(m.id)}>
                {body}
              </MyDeletableLine>
            );
          const who = chats.people[m.sender];
          const prev = chat.messages[i - 1];
          const grouped = prev?.sender === m.sender && (prev.kind === "msg" || prev.kind === "post");
          return (
            <TheirLine key={m.id} time={time} name={who?.name ?? "Member"} handle={who?.handle ?? ""} photo={who?.avatar} grouped={grouped} label={grouped ? undefined : who?.name}>
              {body}
            </TheirLine>
          );
        })}
      </ul>
    );
  }
  if (remote && chats.me) {
    const dm = dmWith(chats, convId);
    if (!dm?.messages.length) return null;
    return (
      <ul className="mx-auto w-full max-w-3xl px-4 pb-4 sm:px-6">
        {dm.messages.map((m, i) => {
          const body = (
            <>
              {m.kind === "post" && m.post_id && <ServerSharedPost postId={m.post_id} />}
              {m.body && <Bubble me={m.sender === chats.me} text={m.body} />}
            </>
          );
          const time = timeLabel(Date.parse(m.at));
          return m.sender === chats.me ? (
            <MyDeletableLine key={m.id} time={time} onDelete={() => removeServer(m.id)}>
              {body}
            </MyDeletableLine>
          ) : (
            <TheirLine key={m.id} time={time} name={dm.other.name} handle={dm.other.handle} photo={dm.other.avatar} grouped={dm.messages[i - 1]?.sender === m.sender}>
              {body}
            </TheirLine>
          );
        })}
      </ul>
    );
  }
  const items = data.chat.filter((c) => c.convId === convId);
  if (!items.length) return null;
  return (
    <ul className="mx-auto w-full max-w-3xl px-4 pb-4 sm:px-6">
      {items.map((it) => {
        if (it.kind === "proposal") {
          const p = data.proposals.find((x) => x.id === it.proposalId);
          if (!p) return null;
          return (
            <li key={it.id} data-chat-event className="flex justify-center py-2">
              <ChatVote
                p={{ ...p, proposer: "You", club: clubName, closesIn: "New" }}
                members={members}
                slug={p.club}
              />
            </li>
          );
        }
        return (
          <MyDeletableLine key={it.id} time={timeLabel(it.at)} onDelete={() => deleteChat(it.id)}>
            {it.kind === "post" && it.postId && <SharedPost postId={it.postId} />}
            {it.text && <Bubble me text={it.text} />}
          </MyDeletableLine>
        );
      })}
    </ul>
  );
}
