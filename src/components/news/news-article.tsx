"use client";

import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { useLocalData } from "@/lib/local-store";
import type { NewsItem } from "@/lib/sample-news";
import { PostActions } from "@/components/activity/post-actions";
import { NewsMeta } from "./news-meta";
import { ShareNews } from "./share-news";

/**
 * The story page. Live stories that have rolled off the news feed are still
 * found if you shared them, from the copy saved with your post.
 */
export function NewsArticle({ id, story }: { id: string; story?: NewsItem }) {
  const saved = useLocalData().posts.find((p) => p.news?.id === id)?.news;
  const n = story ?? saved;

  if (!n)
    return (
      <div className="rounded-card border border-dashed border-border px-5 py-10 text-center text-sm text-muted">
        This story is no longer available.{" "}
        <Link href="/individual" className="font-semibold text-foreground underline">
          Back to Home
        </Link>
      </div>
    );

  return (
    <article>
      <Link href="/individual" className="mb-5 inline-flex items-center gap-1 text-sm font-semibold text-muted hover:text-foreground">
        <ChevronLeft className="size-4" /> Home
      </Link>
      <h1 className="text-2xl leading-tight font-semibold tracking-tight text-balance sm:text-3xl">{n.headline}</h1>
      <div className="mt-2 text-sm [&>p]:text-sm">
        <NewsMeta n={n} />
      </div>
      {n.summary ? (
        <p className="mt-6 text-[17px] leading-relaxed">{n.summary}</p>
      ) : (
        <p className="mt-6 text-[15px] text-muted">No summary was provided for this story.</p>
      )}
      {n.url && (
        <p className="mt-4 text-xs text-subtle">
          Summary from {n.source}.{" "}
          <a href={n.url} target="_blank" rel="noopener noreferrer" className="underline hover:text-foreground">
            Original article
          </a>
        </p>
      )}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <ShareNews item={n} big />
      </div>
      <div className="mt-6 rounded-card border border-border bg-surface px-5 py-3">
        <p className="text-sm font-semibold">Discussion</p>
        <PostActions postId={`news-${n.id}`} likes={0} canRepost={false} />
      </div>
    </article>
  );
}
