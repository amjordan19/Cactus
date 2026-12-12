"use client";

import { timeLabel, useLocalData } from "@/lib/local-store";
import { Bubble, MyLine, SharedPost } from "./chat-parts";
import { ChatVote } from "./chat-vote";

/** What you've added to this chat on this device: messages, shared posts, proposals. */
export function ChatLive({ convId, members, clubName }: { convId: string; members: number; clubName?: string }) {
  const data = useLocalData();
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
