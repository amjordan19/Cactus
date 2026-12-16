"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, MessageCircle, Send, Users } from "lucide-react";
import { addChat } from "@/lib/local-store";
import { sendDm, useChats } from "@/lib/chat-server";
import { isServerId } from "@/lib/social-server";

type Target = { id: string; name: string; kind: "club" | "dm" };

/** Send a feed post into a chat: pick the chat, add a note if you like, send. */
export function SendToChat({ postId, targets: sample }: { postId: string; targets: Target[] }) {
  const router = useRouter();
  const chats = useChats();
  // Your chats with real people come first (for posts saved on the server).
  const real = isServerId(postId) ? chats.dms.map((d) => ({ id: d.other.handle, name: d.other.name, kind: "dm" as const, real: true })) : [];
  const targets: (Target & { real?: boolean })[] = [...real, ...sample.filter((t) => !real.some((r) => r.id === t.id))];
  const [open, setOpen] = useState(false);
  const [to, setTo] = useState<(Target & { real?: boolean }) | null>(null);
  const [note, setNote] = useState("");

  function close() {
    setOpen(false);
    setTo(null);
    setNote("");
  }

  function send() {
    if (!to) return;
    if (to.real) void sendDm(to.id, { text: note.trim(), postId });
    else addChat({ convId: to.id, kind: "post", postId, text: note.trim() || undefined });
    const id = to.id;
    close();
    router.push(`/messages/${id}`);
  }

  return (
    <div className="relative">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => (open ? close() : setOpen(true))}
        className="flex items-center gap-1.5 hover:text-foreground"
      >
        <Send className="size-4" /> Send
      </button>
      {open && (
        <div className="absolute right-0 bottom-full z-20 mb-2 w-64 rounded-xl border border-border bg-surface p-1.5 text-sm text-foreground shadow-lg">
          {!to ? (
            <>
              <p className="px-2.5 pt-1 pb-1.5 text-xs font-semibold text-muted">Send to a chat</p>
              {targets.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTo(t)}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-surface-raised"
                >
                  {t.kind === "club" ? <Users className="size-4 text-muted" /> : <MessageCircle className="size-4 text-muted" />}
                  <span className="truncate">{t.name}</span>
                </button>
              ))}
            </>
          ) : (
            <form
              className="p-1.5"
              onSubmit={(e) => {
                e.preventDefault();
                send();
              }}
            >
              <button type="button" onClick={() => setTo(null)} className="-ml-1 mb-2 flex items-center gap-1 text-xs font-semibold text-muted hover:text-foreground">
                <ChevronLeft className="size-3.5" /> {to.name}
              </button>
              <input
                autoFocus
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Add a note (optional)"
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-border-strong"
              />
              <button type="submit" className="mt-2 w-full rounded-full bg-navy py-2 text-sm font-semibold text-white dark:bg-foreground dark:text-black">
                Send
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
