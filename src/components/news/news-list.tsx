"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, Share2 } from "lucide-react";
import { addPost } from "@/lib/local-store";
import type { NewsItem } from "@/lib/sample-news";
import { NewsTime } from "./news-time";

function Story({ n }: { n: NewsItem }) {
  return (
    <>
      <p className="text-sm leading-snug font-semibold">{n.headline}</p>
      <p className="mt-1 text-xs text-muted">
        {n.symbol && <span className="font-semibold text-foreground">{n.symbol} · </span>}
        {n.source} · <NewsTime item={n} />
      </p>
    </>
  );
}

/** Home page News: headlines for your stocks, each shareable to your feed. */
export function NewsList({ items }: { items: NewsItem[] }) {
  const [sharing, setSharing] = useState<string | null>(null);
  const [shared, setShared] = useState<string[]>([]);
  const [text, setText] = useState("");

  function share(n: NewsItem) {
    addPost({ news: n, text: text.trim() });
    setShared((s) => [...s, n.id]);
    setSharing(null);
    setText("");
  }

  return (
    <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
      {items.map((n) => (
        <li key={n.id} className="px-5 py-3.5">
          <div className="flex items-start gap-3">
            {n.url ? (
              <a href={n.url} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1">
                <Story n={n} />
              </a>
            ) : (
              <Link href={n.symbol ? `/stocks/${n.symbol}` : "/social"} className="min-w-0 flex-1">
                <Story n={n} />
              </Link>
            )}
            {shared.includes(n.id) ? (
              <Link href="/social" className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-gain">
                <Check className="size-3.5" /> Shared
              </Link>
            ) : (
              <button
                type="button"
                aria-label={`Share "${n.headline}" to your feed`}
                aria-expanded={sharing === n.id}
                onClick={() => {
                  setSharing(sharing === n.id ? null : n.id);
                  setText("");
                }}
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border px-2.5 py-1 text-xs font-semibold text-muted hover:bg-surface-raised hover:text-foreground"
              >
                <Share2 className="size-3.5" /> Share
              </button>
            )}
          </div>
          {sharing === n.id && (
            <form
              className="mt-3"
              onSubmit={(e) => {
                e.preventDefault();
                share(n);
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
                <button type="button" onClick={() => setSharing(null)} className="rounded-full border border-border px-3.5 py-1.5 text-sm font-semibold">
                  Cancel
                </button>
                <button type="submit" className="rounded-full bg-navy px-3.5 py-1.5 text-sm font-semibold text-white dark:bg-foreground dark:text-black">
                  Share to feed
                </button>
              </div>
            </form>
          )}
        </li>
      ))}
    </ul>
  );
}
