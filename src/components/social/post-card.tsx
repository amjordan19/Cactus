import { Repeat2, Users } from "lucide-react";
import { cn } from "@/lib/cn";
import type { FeedPost } from "@/lib/sample-feed";
import { getNews } from "@/lib/sample-news";
import { NewsCard } from "@/components/news/news-card";
import Link from "next/link";
import { PostText, StockCard, TradeCard } from "@/components/activity/feed-list-parts";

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
  post: Pick<FeedPost, "author" | "handle" | "time" | "text" | "club" | "trade" | "newsId" | "news" | "stock">;
  actions: React.ReactNode;
  repostedBy?: string;
  /** Where tapping the post goes (its own page). */
  href?: string;
}) {
  const news = post.news ?? getNews(post.newsId);
  const me = post.handle === "you";
  return (
    <li className={cn("relative px-5 py-4", href && "hover:bg-surface-raised/40")}>
      {/* Tapping anywhere on the post opens it; links and buttons inside still work. */}
      {href && <Link href={href} aria-label={`Open ${post.author}'s post`} className="absolute inset-0" />}
      {repostedBy && (
        <p className="mb-1.5 ml-[52px] flex items-center gap-1 text-xs font-semibold text-muted">
          <Repeat2 className="size-3.5" /> {repostedBy} reposted
        </p>
      )}
      <div
        className={cn(
          "flex gap-3",
          href && "pointer-events-none relative [&_a]:pointer-events-auto [&_button]:pointer-events-auto [&_form]:pointer-events-auto [&_input]:pointer-events-auto",
        )}
      >
        <Link
          href={`/people/${post.handle}`}
          aria-label={`${post.author}'s profile`}
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white hover:opacity-90",
            me ? "bg-navy text-xs dark:bg-surface-raised dark:text-foreground" : tone(post.author),
          )}
        >
          {me ? "Me" : post.author[0]}
        </Link>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-baseline gap-x-1.5 text-sm">
            <Link href={`/people/${post.handle}`} className="font-semibold hover:underline">
              {post.author}
            </Link>
            <span className="text-muted">
              @{post.handle} · {post.time}
            </span>
          </p>
          {post.club && (
            <p className="mt-0.5 flex items-center gap-1 text-xs text-muted">
              <Users className="size-3.5" /> {post.club}
            </p>
          )}
          {post.text && <PostText text={post.text} />}
          {news && <NewsCard item={news} />}
          {post.trade && <TradeCard trade={post.trade} />}
          {post.stock && !post.trade && <StockCard symbol={post.stock} />}
          {actions}
        </div>
      </div>
    </li>
  );
}

/** $TICKERs a post is about: tags in its text, its trade and its news. */
export function postTickers(post: Pick<FeedPost, "text" | "trade" | "newsId" | "news" | "stock">) {
  const set = new Set((post.text.match(/\$[A-Z]{1,5}\b/g) ?? []).map((t) => t.slice(1)));
  if (post.trade) set.add(post.trade.symbol);
  if (post.stock) set.add(post.stock);
  const n = post.news ?? getNews(post.newsId);
  if (n?.symbol) set.add(n.symbol);
  return [...set];
}
