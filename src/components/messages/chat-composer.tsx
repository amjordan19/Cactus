"use client";

import { useState } from "react";
import { SendHorizontal } from "lucide-react";
import { addChat } from "@/lib/local-store";
import { sendDm } from "@/lib/chat-server";
import { server } from "@/lib/social-server";

/** The message box pinned at the bottom of a chat. A chat with a real person sends through the server. */
export function ChatComposer({ convId, name, remote }: { convId: string; name: string; remote?: boolean }) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  return (
    <form
      className="mx-auto flex max-w-3xl flex-wrap items-center gap-2 px-4 py-3 sm:px-6"
      onSubmit={async (e) => {
        e.preventDefault();
        const t = text.trim();
        if (!t) return;
        setText("");
        setError("");
        if (remote && server.live()) {
          const err = await sendDm(convId, { text: t });
          if (err) {
            setText(t);
            setError(err === "That person isn't on Cactus." ? err : "Couldn't send. Check your connection and try again.");
          }
          return;
        }
        addChat({ convId, kind: "msg", text: t });
      }}
    >
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={`Message ${name}`}
        aria-label={`Message ${name}`}
        className="min-w-0 flex-1 rounded-full bg-surface-raised px-4 py-3 text-[15px] outline-none placeholder:text-subtle focus:ring-2 focus:ring-border-strong"
      />
      <button
        type="submit"
        disabled={!text.trim()}
        aria-label="Send"
        className="flex size-11 shrink-0 items-center justify-center rounded-full bg-navy text-white transition-opacity disabled:opacity-40 dark:bg-foreground dark:text-black"
      >
        <SendHorizontal className="size-4" />
      </button>
      {error && <p className="w-full px-2 text-xs text-loss">{error}</p>}
    </form>
  );
}
