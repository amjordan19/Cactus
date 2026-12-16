import { Repeat2 } from "lucide-react";
import { cn } from "@/lib/cn";
import type { FeedPost } from "@/lib/sample-feed";
import { getNews } from "@/lib/sample-news";
import { NewsCard } from "@/components/news/news-card";
import Link from "next/link";
import { PostText, TradeCard } from "@/components/activity/feed-list-parts";
import { SentimentPill } from "./social-bits";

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
  post: Pick<FeedPost, "author" | "handle" | "time" | "text" | "club" | "trade" | "newsId" | "news" | "stock" | "sentiment" | "photo">;
  actions: React.ReactNode;
  repostedBy?: string;
  /** Where tapping the post goes (its own page). */
  href?: string;
}) {
  const news = post.news ?? getNews(post.newsId);
  const me = post.handle === "you";
  return (
    <li
      className={cn(
        "relative transition-colors",
        href && "hover:bg-surface-raised/40",
      )}
    >
      {/* Tapping anywhere on the post opens it; links and buttons inside still work. */}
      {href && <Link href={href} aria-label={`Open ${post.author}'s post`} className="absolute inset-0" />}
      <div
        className={cn(
          href && "pointer-events-none relative [&_a]:pointer-events-auto [&_button]:pointer-events-auto [&_form]:pointer-events-auto [&_input]:pointer-events-auto",
        )}
      >
        <div className="px-1 pt-4 pb-3 sm:px-3">
          {repostedBy && (
            <p className="mb-2 flex items-center gap-1 text-xs font-semibold text-muted">
              <Repeat2 className="size-3.5" /> {repostedBy} reposted
            </p>
          )}
          <div className="flex items-center gap-2.5">
            <Link
              href={`/people/${post.handle}`}
              aria-label={`${post.author}'s profile`}
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white hover:opacity-90",
                me ? "bg-navy text-xs dark:bg-surface-raised dark:text-foreground" : tone(post.author),
              )}
            >
              {me ? (
                "Me"
              ) : post.photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={post.photo} alt="" className="size-full rounded-full object-cover" />
              ) : (
                post.author[0]
              )}
            </Link>
            <p className="flex min-w-0 flex-1 items-baseline gap-1.5 text-sm">
              <Link href={`/people/${post.handle}`} className="truncate font-semibold hover:underline">
                {post.author}
              </Link>
              <span className="shrink-0 text-xs text-subtle">{post.time}</span>
            </p>
            <SentimentPill sentiment={post.sentiment} />
          </div>
          {post.text && <PostText text={post.text} />}
          {news && <NewsCard item={news} />}
          {post.trade && <TradeCard trade={post.trade} quiet />}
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
