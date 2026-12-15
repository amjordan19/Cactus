"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { addPost } from "@/lib/local-store";
import type { Sentiment } from "@/lib/sample-feed";
import { SentimentPicker } from "./social-bits";

const tagRe = /\$[A-Z]{1,5}\b/g;

/**
 * Writing a post, on its own screen. Every post is about at least one stock:
 * type $TICKER in the text. You can add your take: bullish, bearish or neutral.
 */
export function ComposePost() {
  const router = useRouter();
  const [text, setText] = useState("");
  const [sentiment, setSentiment] = useState<Sentiment | undefined>();
  const tickers = [...new Set((text.match(tagRe) ?? []).map((t) => t.slice(1)))];
  const ready = text.trim().length > 0 && tickers.length > 0;

  const post = () => {
    if (!ready) return;
    // The first stock leads the post's own page.
    addPost({ text: text.trim(), stock: tickers[0], sentiment });
    router.push("/social");
  };

  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-5 flex items-center justify-between gap-3">
        <Link href="/social" className="text-sm font-semibold text-muted hover:text-foreground">
          Cancel
        </Link>
        <h1 className="text-base font-semibold">New post</h1>
        <button
          type="button"
          onClick={post}
          disabled={!ready}
          className="rounded-full bg-accent px-5 py-2 text-sm font-semibold text-accent-foreground transition disabled:opacity-40"
        >
          Post
        </button>
      </div>

      <div className="flex gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-navy text-xs font-semibold text-white dark:bg-surface-raised dark:text-foreground">
          Me
        </span>
        <textarea
          autoFocus
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={6}
          maxLength={500}
          aria-label="Post text"
          placeholder="What's your take? Tag stocks with $, like $AAPL"
          className="min-h-40 flex-1 resize-none bg-transparent pt-2 text-[17px] leading-relaxed outline-none placeholder:text-subtle"
        />
      </div>
      {/* The stocks come from $TAGS in the text; no separate field. */}
      <div className="mt-1 flex items-center gap-2 pl-[52px] text-xs">
        <div className="flex min-w-0 flex-1 flex-wrap gap-1.5">
          {tickers.length ? (
            tickers.map((t) => (
              <span key={t} className="rounded-full bg-surface-raised px-2.5 py-0.5 font-semibold">
                ${t}
              </span>
            ))
          ) : (
            <span className="text-muted">Tag at least one stock with $</span>
          )}
        </div>
        <span className="tabular shrink-0 text-subtle">{text.length}/500</span>
      </div>

      <section className="mt-4 rounded-card border border-border bg-surface p-4">
        <p className="text-sm font-semibold">Your take{tickers[0] ? ` on $${tickers[0]}` : ""}</p>
        <p className="mt-0.5 mb-3 text-xs text-muted">Optional. Shows on your post and counts toward the stock&apos;s mood on Trending.</p>
        <SentimentPicker value={sentiment} onChange={setSentiment} />
      </section>
    </div>
  );
}
