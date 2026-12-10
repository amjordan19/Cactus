"use client";

import { useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { addPost, useLocalData } from "@/lib/local-store";
import type { FeedPost } from "@/lib/sample-feed";
import { PostActions } from "@/components/activity/post-actions";
import { PostCard, postTickers } from "./post-card";

type Target = { id: string; name: string; kind: "club" | "dm" };

function ago(at: number) {
  const m = Math.round((Date.now() - at) / 60000);
  if (m < 1) return "now";
  if (m < 60) return `${m}m`;
  const h = Math.round(m / 60);
  return h < 24 ? `${h}h` : new Date(at).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

const tagRe = /\$[A-Z]{1,5}\b/g;

/** Social: a stocks-only feed. Every post is about at least one $TICKER. */
export function SocialFeed({ posts, targets }: { posts: FeedPost[]; targets: Target[] }) {
  const data = useLocalData();
  const [text, setText] = useState("");
  const [filter, setFilter] = useState<string | null>(null);
  const tags = [...new Set(text.match(tagRe) ?? [])];
  const ready = tags.length > 0 && text.trim().length > 0;

  const trending = useMemo(() => {
    const count = new Map<string, number>();
    for (const p of posts) for (const t of postTickers(p)) count.set(t, (count.get(t) ?? 0) + 1);
    return [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([t]) => t);
  }, [posts]);

  type Row = { key: string; post: FeedPost; at: number; repostedBy?: string; mine?: boolean };
  const rows: Row[] = [
    ...data.posts
      .slice()
      .reverse()
      .map((p): Row | null => {
        if (p.repostOf) {
          const orig = posts.find((x) => x.id === p.repostOf);
          return orig ? { key: p.id, post: orig, at: p.at, repostedBy: "You" } : null;
        }
        return {
          key: p.id,
          at: p.at,
          mine: true,
          post: { id: p.id, author: "You", handle: "you", time: ago(p.at), text: p.text, newsId: p.newsId, news: p.news, likes: 0, reposts: 0, comments: 0 },
        };
      })
      .filter((r): r is Row => r !== null),
    ...posts.map((p) => ({ key: p.id, post: p, at: 0 })),
  ];
  const shown = filter ? rows.filter((r) => postTickers(r.post).includes(filter)) : rows;

  return (
    <div className="max-w-2xl space-y-4">
      <form
        className="rounded-card border border-border bg-surface px-5 py-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!ready) return;
          addPost({ text: text.trim() });
          setText("");
        }}
      >
        <div className="flex gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-navy text-xs font-semibold text-white dark:bg-surface-raised dark:text-foreground">
            Me
          </span>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={2}
            aria-label="New post"
            placeholder="What's your take? Tag a stock with $, like $SPY"
            className="min-h-[52px] flex-1 resize-none bg-transparent pt-2 text-[15px] outline-none placeholder:text-subtle"
          />
        </div>
        <div className="mt-2 flex items-center justify-between gap-3 pl-[52px]">
          <div className="flex min-w-0 flex-wrap gap-1.5 text-xs">
            {tags.length ? (
              tags.map((t) => (
                <span key={t} className="rounded-full bg-surface-raised px-2 py-0.5 font-semibold">
                  {t}
                </span>
              ))
            ) : (
              <span className="text-subtle">{text.trim() ? "Tag at least one stock to post" : "Posts are about stocks"}</span>
            )}
          </div>
          <button
            type="submit"
            disabled={!ready}
            className="shrink-0 rounded-full bg-navy px-4 py-1.5 text-sm font-semibold text-white disabled:opacity-40 dark:bg-foreground dark:text-black"
          >
            Post
          </button>
        </div>
      </form>

      <div className="-mx-6 flex gap-2 overflow-x-auto px-6 pb-1 sm:mx-0 sm:px-0" aria-label="Filter by stock">
        {[null, ...trending].map((t) => (
          <button
            key={t ?? "all"}
            type="button"
            aria-pressed={filter === t}
            onClick={() => setFilter(t)}
            className={cn(
              "shrink-0 rounded-full border px-3 py-1 text-sm font-semibold transition-colors",
              filter === t
                ? "border-navy bg-navy text-white dark:border-foreground dark:bg-foreground dark:text-black"
                : "border-border text-muted hover:text-foreground",
            )}
          >
            {t ? `$${t}` : "All"}
          </button>
        ))}
      </div>

      {shown.length ? (
        <ul className="divide-y divide-border rounded-card border border-border bg-surface">
          {shown.map((r) => (
            <PostCard
              key={r.key}
              post={r.post}
              repostedBy={r.repostedBy}
              actions={
                <PostActions
                  postId={r.post.id}
                  likes={r.post.likes}
                  reposts={r.post.reposts}
                  replies={r.post.replies}
                  targets={r.mine ? undefined : targets}
                  canRepost={!r.mine}
                />
              }
            />
          ))}
        </ul>
      ) : (
        <p className="rounded-card border border-dashed border-border px-5 py-8 text-center text-sm text-muted">
          No posts about ${filter} yet.
        </p>
      )}
      <p className="text-xs text-subtle">Sample posts. What you post, like and reply is saved on this device for now.</p>
    </div>
  );
}
