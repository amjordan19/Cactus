import { Repeat2 } from "lucide-react";
import { cn } from "@/lib/cn";
import type { FeedPost } from "@/lib/sample-feed";
import { getNews } from "@/lib/sample-news";
import { NewsCard } from "@/components/news/news-card";
import Link from "next/link";
import { PostText, TradeCard } from "@/components/activity/feed-list-parts";
import { AuthorBadges, TickerStrip } from "./social-bits";

const tones = ["bg-navy", "bg-[#2F6B4F]", "bg-[#8A3A50]", "bg-[#3D4F8F]", "bg-[#7A5A1F]", "bg-[#5B3D8F]"];
const tone = (name: string) => tones[[...name].reduce((a, ch) => a + ch.charCodeAt(0), 0) % tones.length];

/**
 * One post on Social. No state of its own, so pages and islands can both use
 * it; the like / reply / repost row is passed in as `actions`.
 */
export function PostCard({
  post,
  actions,
  repostedBy,
  href,
}: {
  post: Pick<FeedPost, "author" | "handle" | "time" | "text" | "club" | "trade" | "newsId" | "news" | "stock" | "sentiment">;
  actions: React.ReactNode;
  repostedBy?: string;
  /** Where tapping the post goes (its own page). */
  href?: string;
}) {
  const news = post.news ?? getNews(post.newsId);
  const me = post.handle === "you";
  const tickers = postTickers(post);
  return (
    <li
      className={cn(
        "relative overflow-hidden rounded-card border border-border bg-surface transition-colors",
        href && "hover:border-border-strong",
      )}
    >
      {/* Tapping anywhere on the post opens it; links and buttons inside still work. */}
      {href && <Link href={href} aria-label={`Open ${post.author}'s post`} className="absolute inset-0" />}
      <div
        className={cn(
          href && "pointer-events-none relative [&_a]:pointer-events-auto [&_button]:pointer-events-auto [&_form]:pointer-events-auto [&_input]:pointer-events-auto",
        )}
      >
        <TickerStrip tickers={tickers} sentiment={post.sentiment} />
        <div className="px-4 pt-3 pb-3.5">
          {repostedBy && (
            <p className="mb-2 flex items-center gap-1 text-xs font-semibold text-muted">
              <Repeat2 className="size-3.5" /> {repostedBy} reposted
            </p>
          )}
          <div className="flex items-start gap-2.5">
            <Link
              href={`/people/${post.handle}`}
              aria-label={`${post.author}'s profile`}
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white hover:opacity-90",
                me ? "bg-navy text-xs dark:bg-surface-raised dark:text-foreground" : tone(post.author),
              )}
            >
              {me ? "Me" : post.author[0]}
            </Link>
            <div className="min-w-0 flex-1">
              <p className="flex items-baseline justify-between gap-2 text-sm">
                <Link href={`/people/${post.handle}`} className="truncate font-semibold hover:underline">
                  {post.author}
                </Link>
                <span className="shrink-0 text-xs text-subtle">{post.time}</span>
              </p>
              <AuthorBadges handle={post.handle} club={post.club} className="mt-0.5" />
            </div>
          </div>
          {post.text && <PostText text={post.text} />}
          {news && <NewsCard item={news} />}
          {post.trade && <TradeCard trade={post.trade} />}
          {actions}
        </div>
      </div>
    </li>
  );
}

/** $TICKERs a post is about: tags in its text, its trade and its news. */
export function postTickers(post: Pick<FeedPost, "text" | "trade" | "newsId" | "news" | "stock">) {
  // The attached stock or trade leads, then tags in the order they appear.
  const set = new Set<string>();
  if (post.stock) set.add(post.stock);
  if (post.trade) set.add(post.trade.symbol);
  for (const t of post.text.match(/\$[A-Z]{1,5}\b/g) ?? []) set.add(t.slice(1));
  const n = post.news ?? getNews(post.newsId);
  if (n?.symbol) set.add(n.symbol);
  return [...set];
}
