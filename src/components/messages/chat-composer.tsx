"use client";

import { useState } from "react";
import { SendHorizontal } from "lucide-react";
import { addChat } from "@/lib/local-store";

/** The message box pinned at the bottom of a chat. */
export function ChatComposer({ convId, name }: { convId: string; name: string }) {
  const [text, setText] = useState("");
  return (
    <form
      className="mx-auto flex max-w-3xl items-center gap-2 px-4 py-3 sm:px-6"
      onSubmit={(e) => {
        e.preventDefault();
        const t = text.trim();
        if (!t) return;
        addChat({ convId, kind: "msg", text: t });
        setText("");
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
    </form>
  );
}
