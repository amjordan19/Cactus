import { Heart, MessageCircle, Users } from "lucide-react";
import { feed, type FeedPost } from "@/lib/sample-feed";
import { chatTargets } from "@/lib/sample-chats";
import { Island } from "@/components/islands/island";
import { PostText, TradeCard } from "./feed-list-parts";


export function Post({ post }: { post: FeedPost }) {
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
          <Island name="SendToChat" props={{ postId: post.id, targets: chatTargets }} />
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
