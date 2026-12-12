"use client";

import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { useLocalData } from "@/lib/local-store";
import type { FeedPost } from "@/lib/sample-feed";
import { PostActions } from "@/components/activity/post-actions";
import { PostCard } from "./post-card";

type Target = { id: string; name: string; kind: "club" | "dm" };

/** One post on its own page: the post, then every comment, then a box to add yours. */
export function PostDetail({ id, post, targets }: { id: string; post: FeedPost | null; targets: Target[] }) {
  const data = useLocalData();
  // Your own posts live on this device, so they're looked up here.
  const own = data.posts.find((p) => p.id === id && !p.repostOf);
  const shown: FeedPost | null =
    post ??
    (own
      ? {
          id: own.id,
          author: "You",
          handle: "you",
          time: new Date(own.at).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
          text: own.text,
          newsId: own.newsId,
          news: own.news,
          stock: own.stock,
          likes: 0,
          reposts: 0,
          comments: 0,
        }
      : null);
  const mine = shown?.handle === "you";

  return (
    <div className="max-w-2xl">
      <Link href="/social" className="-ml-1 mb-5 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-foreground">
        <ChevronLeft className="size-4" /> Social
      </Link>
      {shown ? (
        <ul className="rounded-card border border-border bg-surface">
          <PostCard
            post={shown}
            actions={
              <PostActions
                postId={shown.id}
                likes={shown.likes}
                reposts={shown.reposts}
                replies={shown.replies}
                targets={mine ? undefined : targets}
                canRepost={!mine}
                expanded
              />
            }
          />
        </ul>
      ) : (
        <p className="rounded-card border border-dashed border-border px-5 py-10 text-center text-sm text-muted">This post isn&apos;t available.</p>
      )}
    </div>
  );
}
