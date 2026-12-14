"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LineChart, Search, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { addPost } from "@/lib/local-store";
import { catalog } from "@/lib/catalog";
import { StockCard } from "@/components/activity/feed-list-parts";
import type { Sentiment } from "@/lib/sample-feed";
import { SentimentPicker } from "./social-bits";

const tagRe = /\$[A-Z]{1,5}\b/g;

/**
 * Writing a post, on its own screen. Every post is about at least one stock:
 * type $TICKER in the text or pick one below. One picked stock can ride along
 * as a card with its price.
 */
export function ComposePost() {
  const router = useRouter();
  const [text, setText] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [find, setFind] = useState("");
  const [card, setCard] = useState(true);
  const [sentiment, setSentiment] = useState<Sentiment | undefined>();
  const typed = [...new Set((text.match(tagRe) ?? []).map((t) => t.slice(1)))];
  const tickers = [...new Set([...picked, ...typed])];
  const ready = text.trim().length > 0 && tickers.length > 0;
  const lq = find.trim().replace(/^\$/, "").toLowerCase();
  const matches = lq
    ? [...new Map(catalog.filter((c) => c.symbol.toLowerCase().startsWith(lq) || c.name.toLowerCase().includes(lq)).map((c) => [c.symbol, c.name]))].slice(0, 6)
    : [];
  const cardSymbol = card ? tickers[0] : undefined;

  const post = () => {
    if (!ready) return;
    const missing = picked.filter((t) => !typed.includes(t));
    const body = missing.length ? `${text.trim()} ${missing.map((t) => `$${t}`).join(" ")}` : text.trim();
    addPost({ text: body, stock: cardSymbol, sentiment });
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
      <p className="tabular mt-1 text-right text-xs text-subtle">{text.length}/500</p>

      <section className="mt-4 rounded-card border border-border bg-surface p-4">
        <p className="text-sm font-semibold">Stocks in this post</p>
        <div className="mt-2 flex min-h-8 flex-wrap gap-1.5">
          {tickers.length ? (
            tickers.map((t) => (
              <span key={t} className="inline-flex items-center gap-1 rounded-full bg-surface-raised py-1 pr-1.5 pl-3 text-sm font-semibold">
                ${t}
                {picked.includes(t) && !typed.includes(t) && (
                  <button type="button" aria-label={`Remove ${t}`} onClick={() => setPicked(picked.filter((x) => x !== t))} className="rounded-full p-0.5 text-muted hover:text-foreground">
                    <X className="size-3.5" />
                  </button>
                )}
              </span>
            ))
          ) : (
            <span className="text-sm text-muted">Every post is about at least one stock. Add one below or type $TICKER.</span>
          )}
        </div>
        <label className="relative mt-3 block">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-subtle" />
          <input
            value={find}
            onChange={(e) => setFind(e.target.value)}
            placeholder="Add a stock"
            aria-label="Add a stock"
            className="h-10 w-full rounded-full border border-border bg-surface pr-3 pl-10 text-sm outline-none focus:border-accent"
          />
        </label>
        {matches.length > 0 && (
          <ul className="mt-2 divide-y divide-border overflow-hidden rounded-xl border border-border">
            {matches.map(([symbol, name]) => (
              <li key={symbol}>
                <button
                  type="button"
                  onClick={() => {
                    if (!tickers.includes(symbol)) setPicked([...picked, symbol]);
                    setFind("");
                  }}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-surface-raised/60"
                >
                  <span className="font-semibold">${symbol}</span>
                  <span className="min-w-0 truncate text-muted">{name}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {tickers.length > 0 && (
          <label className="mt-4 flex cursor-pointer items-center justify-between gap-3 text-sm">
            <span className="flex items-center gap-2">
              <LineChart className="size-4 text-muted" /> Attach a ${tickers[0]} card with its price
            </span>
            <input type="checkbox" checked={card} onChange={(e) => setCard(e.target.checked)} className={cn("size-4 accent-[var(--accent)]")} />
          </label>
        )}
      </section>
      <section className="mt-4 rounded-card border border-border bg-surface p-4">
        <p className="text-sm font-semibold">Your take{tickers[0] ? ` on $${tickers[0]}` : ""}</p>
        <p className="mt-0.5 mb-3 text-xs text-muted">Optional. Shows on your post and counts toward the stock&apos;s mood on Trending.</p>
        <SentimentPicker value={sentiment} onChange={setSentiment} />
      </section>
      {cardSymbol && (
        <div className="mt-4">
          <p className="text-xs font-semibold text-muted">Preview</p>
          <StockCard symbol={cardSymbol} />
        </div>
      )}
    </div>
  );
}
