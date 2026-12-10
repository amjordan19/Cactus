"use client";

import { getNews } from "@/lib/sample-news";
import { useLocalData } from "@/lib/local-store";
import { NewsCard } from "@/components/news/news-card";
import { PostText } from "./feed-list-parts";
import { PostActions } from "./post-actions";

function ago(at: number) {
  const m = Math.round((Date.now() - at) / 60000);
  if (m < 1) return "now";
  if (m < 60) return `${m}m`;
  const h = Math.round(m / 60);
  return h < 24 ? `${h}h` : new Date(at).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** Your own posts, newest first, above the sample feed. */
export function MyPosts() {
  const { posts } = useLocalData();
  if (!posts.length) return null;
  return (
    <ul className="divide-y divide-border rounded-card border border-border bg-surface">
      {posts
        .slice()
        .reverse()
        .map((p) => {
          const n = getNews(p.newsId);
          return (
            <li key={p.id} className="flex gap-3 px-5 py-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-navy text-xs font-semibold text-white dark:bg-surface-raised dark:text-foreground">
                Me
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-baseline gap-x-1.5 text-sm">
                  <span className="font-semibold">You</span>
                  <span className="text-muted">· {ago(p.at)}</span>
                  {n && <span className="text-muted">· shared news</span>}
                </p>
                {p.text && <PostText text={p.text} />}
                {n && <NewsCard item={n} />}
                <PostActions postId={p.id} likes={0} />
              </div>
            </li>
          );
        })}
    </ul>
  );
}
