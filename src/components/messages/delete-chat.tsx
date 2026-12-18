"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { deleteDm, dmWith, useChats } from "@/lib/chat-server";

/**
 * Deletes a one-on-one chat from your inbox, like iMessage: the other person
 * keeps their copy. Shown in the chat's header once it has messages.
 */
export function DeleteChat({ handle }: { handle: string }) {
  const chats = useChats();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const dm = chats.me ? dmWith(chats, handle) : undefined;
  if (!dm?.messages.length && !busy) return null;
  const first = dm?.other.name.split(" ")[0] ?? "They";
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Delete chat"
        className="shrink-0 rounded-full p-2 text-muted hover:bg-surface-raised hover:text-foreground"
      >
        <Trash2 className="size-5" />
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center" onClick={() => !busy && setOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-chat-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-card bg-surface p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-xl"
          >
            <h2 id="delete-chat-title" className="text-base font-semibold">
              Delete this chat?
            </h2>
            <p className="mt-1.5 text-sm text-muted">
              It&apos;s removed from your messages. {first} still has their copy, and if they write again it comes back with just the new messages.
            </p>
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => setOpen(false)}
                className="flex-1 rounded-full border border-border py-2.5 text-sm font-semibold hover:bg-surface-raised"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  const error = await deleteDm(handle);
                  if (error) {
                    setBusy(false);
                    window.dispatchEvent(new CustomEvent("cactus-error", { detail: "Couldn't delete that chat. Try again." }));
                    return;
                  }
                  router.push("/messages");
                }}
                className="flex-1 rounded-full bg-loss py-2.5 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-60 dark:text-black"
              >
                {busy ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
