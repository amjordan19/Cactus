import { Heart, MessageCircle, Send, Users } from "lucide-react";
import { cn } from "@/lib/cn";
import { feed, tradeQuote, type FeedPost } from "@/lib/sample-feed";
import { instruments } from "@/lib/sample-market";
import { Spark } from "@/components/portfolio/sections";
import { conversations } from "@/lib/sample-chats";
import Link from "next/link";

/** Send a post into any chat. A <details> popover, so it works without JS. */
function ShareMenu() {
  return (
    <details className="relative">
      <summary className="flex cursor-pointer list-none items-center gap-1.5 hover:text-foreground [&::-webkit-details-marker]:hidden">
        <Send className="size-4" /> Send
      </summary>
      <div className="absolute right-0 bottom-full z-10 mb-2 w-60 rounded-xl border border-border bg-surface p-1.5 text-sm text-foreground shadow-lg">
        <p className="px-2.5 pt-1 pb-1.5 text-xs font-semibold text-muted">Send to a chat</p>
        {conversations.map((c) => (
          <Link key={c.id} href={`/messages/${c.id}`} className="flex items-center gap-2 rounded-lg px-2.5 py-2 hover:bg-surface-raised">
            {c.kind === "club" ? <Users className="size-4 text-muted" /> : <MessageCircle className="size-4 text-muted" />}
            <span className="truncate">{c.name}</span>
          </Link>
        ))}
      </div>
    </details>
  );
}

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

/** Text with $TICKER tags picked out. */
export function PostText({ text }: { text: string }) {
  return (
    <p className="mt-2 text-[15px] leading-relaxed">
      {text.split(/(\$[A-Z]{1,5}\b)/g).map((part, i) =>
        /^\$[A-Z]+$/.test(part) ? (
          <span key={i} className="font-semibold text-navy dark:text-foreground underline decoration-border-strong underline-offset-2">
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </p>
  );
}

export function TradeCard({ trade }: { trade: NonNullable<FeedPost["trade"]> }) {
  const q = tradeQuote(trade.symbol);
  return (
    <div className="mt-3 flex items-center gap-3 rounded-xl border border-border bg-surface-raised/40 px-4 py-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-navy text-[10px] font-bold text-white dark:bg-foreground dark:text-black">
        {trade.symbol}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">
          {trade.action} {trade.shares} {trade.shares === 1 ? "share" : "shares"} of {trade.symbol}
        </p>
        <p className="truncate text-xs text-muted">{instruments[trade.symbol]?.name}</p>
      </div>
      <Spark values={q.spark} up={q.up} className="hidden h-8 w-16 sm:block" />
      <div className="text-right">
        <p className="tabular text-sm font-semibold">{usd.format(q.price)}</p>
        <p className={cn("tabular text-xs", q.up ? "text-gain" : "text-loss")}>
          {q.up ? "+" : "−"}
          {Math.abs(q.pct).toFixed(2)}% today
        </p>
      </div>
    </div>
  );
}

function Post({ post }: { post: FeedPost }) {
  return (
    <li className="flex gap-3 px-5 py-4">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-navy text-sm font-semibold text-white dark:bg-surface-raised dark:text-foreground">
        {post.author[0]}
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-baseline gap-x-1.5 text-sm">
          <span className="font-semibold">{post.author}</span>
          <span className="text-muted">@{post.handle} · {post.time}</span>
        </p>
        {post.club && (
          <p className="mt-0.5 flex items-center gap-1 text-xs text-muted">
            <Users className="size-3.5" /> {post.club}
          </p>
        )}
        <PostText text={post.text} />
        {post.trade && <TradeCard trade={post.trade} />}
        <div className="mt-3 flex gap-6 text-xs text-muted">
          <button type="button" title="Liking comes later" className="flex items-center gap-1.5 hover:text-foreground">
            <Heart className="size-4" /> {post.likes}
          </button>
          <button type="button" title="Comments come later" className="flex items-center gap-1.5 hover:text-foreground">
            <MessageCircle className="size-4" /> {post.comments}
          </button>
          <ShareMenu />
        </div>
      </div>
    </li>
  );
}

/** Composer (not wired yet) and the sample posts. */
export function FeedList() {
  return (
    <div className="max-w-2xl space-y-4">
      <div className="flex items-center gap-3 rounded-card border border-border bg-surface px-5 py-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-navy text-xs font-semibold text-white dark:bg-surface-raised dark:text-foreground">
          Me
        </span>
        <p className="flex-1 text-sm text-subtle">Share an idea… use $ to tag a stock</p>
        <button type="button" disabled className="rounded-full bg-navy px-4 py-1.5 text-sm font-semibold text-white opacity-50 dark:bg-foreground dark:text-black">
          Post
        </button>
      </div>
      <ul className="divide-y divide-border rounded-card border border-border bg-surface">
        {feed.map((p) => (
          <Post key={p.id} post={p} />
        ))}
      </ul>
      <p className="text-xs text-subtle">Sample posts. Tap Send to share a post into any chat. Posting, likes and comments come later.</p>
    </div>
  );
}
