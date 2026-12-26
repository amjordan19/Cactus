"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUp, ChevronLeft } from "lucide-react";
import { MoreMenu } from "@/components/social/more-menu";
import { Clean } from "@/components/ui/clean";
import { clubChatOf, sendClubMessage, useChats } from "@/lib/chat-server";
import { cn } from "@/lib/cn";
import { readChat } from "@/lib/notifications-server";
import { markSeen, useClub } from "./room";
import { ClubPicture, Face, MUTE, NAVY, round, Waiting } from "./ui";

/** /waiting/chat: your club's chat, full screen. */
export function Chat() {
  return (
    <Waiting>
      <ChatInside />
    </Waiting>
  );
}

function ChatInside() {
  const router = useRouter();
  const { ready, club } = useClub();
  const chats = useChats();
  const messages = clubChatOf(chats, club?.id)?.messages ?? [];
  const end = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const count = messages.length;
  const slug = club?.slug;
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
    if (!slug || !count) return;
    markSeen(slug);
    void readChat(`/messages/${slug}`);
  }, [count, slug]);
  useEffect(() => {
    if (ready && !slug) router.replace("/waiting");
  }, [ready, slug, router]);

  return (
    <main className="fixed inset-0 h-dvh bg-white text-[17px] leading-[1.3] text-[#03031c] scheme-light">
      <div className="mx-auto flex h-full max-w-[640px] flex-col">
        <div className={cn(NAVY, "flex shrink-0 items-center gap-2 pt-[calc(env(safe-area-inset-top)+10px)] pr-4 pb-3 pl-2")}>
          <button type="button" onClick={() => router.push("/waiting")} aria-label="Back to the club" className={round}>
            <ChevronLeft className="size-[26px]" />
          </button>
          {club && <ClubPicture name={club.name} photo={club.photo} className="size-[42px] text-base" />}
          <h1 className="ml-1 min-w-0 truncate text-xl font-semibold tracking-[-0.02em]">{club?.name}</h1>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <ul className="flex min-h-full flex-col justify-end gap-3.5 p-4">
            {messages.map((m, i) => {
              if (m.kind !== "msg")
                return (
                  <li key={m.id} className={cn("self-center text-center text-sm", MUTE)}>
                    <Clean text={m.body} />
                  </li>
                );
              const bubble = "max-w-[78%] rounded-[22px] px-[15px] py-[11px] break-words whitespace-pre-wrap";
              if (m.sender === chats.me)
                return (
                  <li key={m.id} className={cn(bubble, "self-end rounded-br-md bg-[#0af97a]")}>
                    <Clean text={m.body} />
                  </li>
                );
              const who = m.sender ? chats.people[m.sender] : undefined;
              const prev = messages[i - 1];
              const grouped = prev?.kind === "msg" && prev.sender === m.sender;
              return (
                <li key={m.id} className={cn("flex items-end gap-[9px]", grouped && "-mt-2")}>
                  <Face name={who?.name ?? "Member"} photo={who?.avatar} className="size-[38px] text-xs" />
                  <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
                    {!grouped && <span className={cn("pl-1.5 text-sm", MUTE)}>{(who?.name ?? "Member").split(" ")[0]}</span>}
                    <div className="flex max-w-full items-center gap-1">
                      <div className={cn(bubble, "max-w-full min-w-0 rounded-bl-md bg-[#f1f1f8]")}>
                        <Clean text={m.body} />
                      </div>
                      {who && <MoreMenu kind="message" target={m.id} person={who} small className="shrink-0" />}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          <div ref={end} />
        </div>
        <form
          className="flex shrink-0 flex-wrap gap-2.5 border-t border-[#dcdcec] px-4 pt-2.5 pb-[max(env(safe-area-inset-bottom),12px)]"
          onSubmit={async (e) => {
            e.preventDefault();
            const t = text.trim();
            if (!t || !slug) return;
            setText("");
            setError("");
            if (await sendClubMessage(slug, { text: t })) {
              setText(t);
              setError("That didn’t send. Check your connection and try again.");
            }
          }}
        >
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={2000}
            placeholder="Message"
            aria-label="Message"
            className="h-12 min-w-0 flex-1 rounded-full bg-[#f1f1f8] px-[18px] outline-none placeholder:text-[#5d5d7f] focus:ring-2 focus:ring-[#c9cbe6]"
          />
          <button type="submit" aria-label="Send" disabled={!text.trim()} className={cn(round, NAVY, "size-12 disabled:opacity-40")}>
            <ArrowUp className="size-[22px]" />
          </button>
          {error && (
            <p role="alert" className="w-full px-2 text-sm text-[#c90d25]">
              {error}
            </p>
          )}
        </form>
      </div>
    </main>
  );
}
