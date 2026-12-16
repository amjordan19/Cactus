"use client";

import { timeLabel, useLocalData } from "@/lib/local-store";
import { dmWith, useChats } from "@/lib/chat-server";
import { Bubble, MyLine, SharedPost, TheirLine } from "./chat-parts";
import { ChatVote } from "./chat-vote";

/**
 * What's in this chat beyond the sample lines: with a real person, every
 * message from the server (both of you); otherwise what you added on this
 * device (messages, shared posts, proposals).
 */
export function ChatLive({ convId, members, clubName, remote }: { convId: string; members: number; clubName?: string; remote?: boolean }) {
  const data = useLocalData();
  const chats = useChats();
  if (remote && chats.me) {
    const dm = dmWith(chats, convId);
    if (!dm?.messages.length) return null;
    return (
      <ul className="mx-auto w-full max-w-3xl px-4 pb-4 sm:px-6">
        {dm.messages.map((m, i) => {
          const body = (
            <>
              {m.kind === "post" && m.post_id && <SharedPost postId={m.post_id} />}
              {m.body && <Bubble me={m.sender === chats.me} text={m.body} />}
            </>
          );
          const time = timeLabel(Date.parse(m.at));
          return m.sender === chats.me ? (
            <MyLine key={m.id} time={time}>
              {body}
            </MyLine>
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
          <MyLine key={it.id} time={timeLabel(it.at)}>
            {it.kind === "post" && it.postId && <SharedPost postId={it.postId} />}
            {it.text && <Bubble me text={it.text} />}
          </MyLine>
        );
      })}
    </ul>
  );
}
