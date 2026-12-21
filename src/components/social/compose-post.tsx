"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { addPost } from "@/lib/local-store";
import type { Sentiment } from "@/lib/sample-feed";
import { StockLogo } from "@/components/stocks/stock-logo";
import { cn } from "@/lib/cn";
import { useTickerSearch, useTickerStatus } from "@/lib/ticker-lookup";
import { SentimentPicker } from "./social-bits";

const tagRe = /\$[A-Z]{1,5}\b/g;
/** A $tag being typed right before the cursor, like "$app". */
const typingRe = /(^|[^\w$])\$([A-Za-z]{1,5})$/;

/**
 * Writing a post, on its own screen. Every post is about at least one stock:
 * type $ and a ticker or company, then pick it from the list. Only real
 * tickers count. You can add your take: bullish, bearish or neutral.
 */
export function ComposePost() {
  const router = useRouter();
  const box = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState("");
  const [caret, setCaret] = useState(0);
  const [sentiment, setSentiment] = useState<Sentiment | undefined>();
  const tickers = [...new Set((text.match(tagRe) ?? []).map((t) => t.slice(1)))];
  const status = useTickerStatus(tickers);
  const fake = tickers.filter((t) => status[t] === "fake");
  const real = tickers.filter((t) => status[t] === "real");
  const ready = text.trim().length > 0 && real.length > 0 && real.length === tickers.length;

  // Suggestions for the $tag being typed.
  const typing = text.slice(0, caret).match(typingRe)?.[2] ?? "";
  const { hits, done } = useTickerSearch(typing.toUpperCase(), 6);
  const showHits = typing.length > 0 && !(hits.length === 1 && hits[0].symbol === typing);

  const pick = (symbol: string) => {
    const start = caret - typing.length;
    const rest = text.slice(caret).replace(/^[A-Za-z]*/, "");
    const add = rest.startsWith(" ") ? "" : " ";
    const next = (text.slice(0, start) + symbol + add + rest).slice(0, 500);
    const at = Math.min(start + symbol.length + 1, next.length);
    setText(next);
    setCaret(at);
    requestAnimationFrame(() => {
      box.current?.focus();
      box.current?.setSelectionRange(at, at);
    });
  };

  const post = () => {
    if (!ready) return;
    // The first stock leads the post's own page.
    addPost({ text: text.trim(), stock: real[0], sentiment });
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
          ref={box}
          autoFocus
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setCaret(e.target.selectionStart);
          }}
          onSelect={(e) => setCaret(e.currentTarget.selectionStart)}
          onKeyDown={(e) => {
            if (showHits && hits[0] && (e.key === "Enter" || e.key === "Tab")) {
              e.preventDefault();
              pick(hits[0].symbol);
            }
          }}
          rows={6}
          maxLength={500}
          aria-label="Post text"
          placeholder="What's your take? Tag stocks with $, like $AAPL"
          className="min-h-40 flex-1 resize-none bg-transparent pt-2 text-[17px] leading-relaxed outline-none placeholder:text-subtle"
        />
      </div>
      {showHits && (
        <ul className="mt-2 ml-[52px] divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
          {hits.length ? (
            hits.map((h) => (
              <li key={h.symbol}>
                <button
                  type="button"
                  // Keep the cursor in the text while tapping.
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pick(h.symbol)}
                  className="flex w-full items-center gap-3 px-3.5 py-2 text-left hover:bg-surface-raised/60"
                >
                  <StockLogo symbol={h.symbol} className="size-7" />
                  <span className="w-14 shrink-0 text-sm font-bold">{h.symbol}</span>
                  <span className="min-w-0 flex-1 truncate text-sm text-muted">{h.name}</span>
                </button>
              </li>
            ))
          ) : (
            <li className="px-3.5 py-2.5 text-sm text-muted">
              {done ? <>No stock matches &ldquo;{typing}&rdquo;</> : "Searching\u2026"}
            </li>
          )}
        </ul>
      )}
      {/* The stocks come from $TAGS in the text; no separate field. */}
      <div className="mt-1 flex items-center gap-2 pl-[52px] text-xs">
        <div className="flex min-w-0 flex-1 flex-wrap gap-1.5">
          {tickers.length ? (
            tickers.map((t) => (
              <span
                key={t}
                className={cn(
                  "rounded-full px-2.5 py-0.5 font-semibold",
                  status[t] === "fake" ? "bg-loss/12 text-loss line-through" : "bg-surface-raised",
                  status[t] !== "real" && status[t] !== "fake" && "text-subtle",
                )}
              >
                ${t}
              </span>
            ))
          ) : (
            <span className="text-muted">Tag at least one stock with $</span>
          )}
        </div>
        <span className="tabular shrink-0 text-subtle">{text.length}/500</span>
      </div>
      {fake.length > 0 && (
        <p className="mt-1.5 pl-[52px] text-xs text-loss">
          {fake.map((t) => `$${t}`).join(", ")} {fake.length > 1 ? "aren't real tickers" : "isn't a real ticker"}
        </p>
      )}

      <section className="mt-4 rounded-card border border-border bg-surface p-4">
        <p className="text-sm font-semibold">Your take{real[0] ? ` on $${real[0]}` : ""}</p>
        <p className="mt-0.5 mb-3 text-xs text-muted">Optional</p>
        <SentimentPicker value={sentiment} onChange={setSentiment} />
      </section>
    </div>
  );
}
