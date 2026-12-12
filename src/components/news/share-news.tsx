"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, Share2 } from "lucide-react";
import { addPost } from "@/lib/local-store";
import type { NewsItem } from "@/lib/sample-news";

/** Share a story to your feed, with an optional comment. */
export function ShareNews({ item, big = false }: { item: NewsItem; big?: boolean }) {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const [text, setText] = useState("");

  if (done)
    return (
      <Link href="/social" className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-gain">
        <Check className="size-3.5" /> Shared to your feed
      </Link>
    );

  return (
    <div className={big ? "w-full" : "contents"}>
      <button
        type="button"
        aria-label={`Share "${item.headline}" to your feed`}
        aria-expanded={open}
        onClick={() => {
          setOpen(!open);
          setText("");
        }}
        className={
          big
            ? "inline-flex items-center gap-1.5 rounded-full bg-navy px-4 py-2 text-sm font-semibold text-white dark:bg-foreground dark:text-black"
            : "inline-flex shrink-0 items-center gap-1 rounded-full border border-border px-2.5 py-1 text-xs font-semibold text-muted hover:bg-surface-raised hover:text-foreground"
        }
      >
        <Share2 className={big ? "size-4" : "size-3.5"} /> Share{big ? " to feed" : ""}
      </button>
      {open && (
        <form
          className="order-last mt-3 basis-full"
          onSubmit={(e) => {
            e.preventDefault();
            addPost({ news: item, text: text.trim() });
            setDone(true);
          }}
        >
          <textarea
            autoFocus
            rows={2}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Add a comment (optional)"
            className="w-full resize-none rounded-xl border border-border-strong bg-surface px-3 py-2 text-sm"
          />
          <div className="mt-2 flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="rounded-full border border-border px-3.5 py-1.5 text-sm font-semibold">
              Cancel
            </button>
            <button type="submit" className="rounded-full bg-navy px-3.5 py-1.5 text-sm font-semibold text-white dark:bg-foreground dark:text-black">
              Share to feed
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
