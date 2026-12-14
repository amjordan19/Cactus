"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Heart, MessageCircle, Repeat2, Users } from "lucide-react";
import { cn } from "@/lib/cn";
import { addComment, timeLabel, toggleFollow, toggleLike, toggleRepost, useLocalData } from "@/lib/local-store";
import { defaultFollows, handleFor } from "@/lib/people";
import type { FeedPost, SampleReply } from "@/lib/sample-feed";
import type { MyComment } from "@/lib/local-store";
import { getNews } from "@/lib/sample-news";
import { NewsCard } from "@/components/news/news-card";
import { PostText, StockCard, TradeCard } from "@/components/activity/feed-list-parts";
import { SendToChat } from "@/components/activity/send-to-chat";
import { MyAvatar } from "@/components/settings/account-settings";
import { Avatar } from "./social-feed";

type Target = { id: string; name: string; kind: "club" | "dm" };

/** A person's picture, linking to their profile. */
function Face({ name, handle, size }: { name: string; handle?: string; size: string }) {
  const face = handle === "you" ? <MyAvatar size={size} /> : <Avatar name={name} size={size} />;
  return handle ? (
    <Link href={`/people/${handle}`} aria-label={`${name}'s profile`} className="shrink-0 rounded-full hover:opacity-90">
      {face}
    </Link>
  ) : (
    face
  );
}

/**
 * One post on its own page, laid out like a single post on Twitter/X: the
 * post at full size, its counts and actions, a reply box, then each reply as
 * its own row.
 */
export function PostDetail({ id, post, targets }: { id: string; post: FeedPost | null; targets: Target[] }) {
  const data = useLocalData();
  const [text, setText] = useState("");
  // The comments opened on top of the post, outermost first.
  const [focus, setFocus] = useState<string[]>([]);
  // Your own posts live on this device, so they're looked up here.
  const own = data.posts.find((p) => p.id === id && !p.repostOf);
  const shown: FeedPost | null =
    post ??
    (own
      ? {
          id: own.id,
          author: "You",
          handle: "you",
          time: timeLabel(own.at),
          text: own.text,
          newsId: own.newsId,
          news: own.news,
          stock: own.stock,
          likes: 0,
          reposts: 0,
          comments: 0,
        }
      : null);

  const back = (
    <div className="mb-2 flex items-center gap-4">
      <Link href="/social" aria-label="Back to Social" className="-ml-2 rounded-full p-2 hover:bg-surface-raised">
        <ArrowLeft className="size-5" />
      </Link>
      <h1 className="text-lg font-semibold">Post</h1>
    </div>
  );
  if (!shown)
    return (
      <div className="max-w-2xl">
        {back}
        <p className="py-10 text-center text-sm text-muted">This post isn&apos;t available.</p>
      </div>
    );

  const mine = shown.handle === "you";
  const follows = data.follows ?? defaultFollows;
  const following = follows.includes(shown.handle);
  const liked = !!data.likes[shown.id];
  const reposted = data.posts.some((p) => p.repostOf === shown.id);
  const likes = shown.likes + (liked ? 1 : 0);
  const reposts = shown.reposts + (reposted ? 1 : 0);
  const tree = buildThread(shown, data.comments);
  const trail = focus.map((cid) => findNode(tree, cid)).filter((n): n is Thread => !!n);
  const focused = trail.at(-1);
  const replies = tree;
  const news = shown.news ?? getNews(shown.newsId);
  const send = () => {
    if (!text.trim()) return;
    addComment(shown.id, text.trim());
    setText("");
  };
  const open = (cid: string) => {
    setFocus((f) => [...f, cid]);
    window.scrollTo({ top: 0 });
  };

  if (focused)
    return (
      <CommentView
        post={shown}
        trail={trail}
        onBack={() => setFocus((f) => f.slice(0, -1))}
        onJump={(depth) => setFocus((f) => f.slice(0, depth))}
        onOpen={open}
        likes={data.likes}
      />
    );

  return (
    <div className="max-w-2xl">
      {back}

      <article className="pt-2">
        <div className="flex items-center gap-3">
          <Face name={shown.author} handle={shown.handle} size="size-12 text-base" />
          <div className="min-w-0 flex-1">
            <Link href={`/people/${shown.handle}`} className="block truncate font-semibold hover:underline">
              {shown.author}
            </Link>
            <p className="truncate text-sm text-muted">@{shown.handle}</p>
          </div>
          {!mine && (
            <button
              type="button"
              onClick={() => toggleFollow(shown.handle, follows)}
              aria-pressed={following}
              className={cn(
                "shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold",
                following ? "border border-border hover:bg-surface-raised" : "bg-foreground text-background hover:opacity-90",
              )}
            >
              {following ? "Following" : "Follow"}
            </button>
          )}
        </div>
        {shown.club && (
          <p className="mt-3 flex items-center gap-1 text-sm text-muted">
            <Users className="size-4" /> {shown.club}
          </p>
        )}
        <div className="mt-3 text-[17px] leading-relaxed [&_p]:text-[17px]">
          <PostText text={shown.text} />
        </div>
        {news && <NewsCard item={news} />}
        {shown.trade && <TradeCard trade={shown.trade} />}
        {shown.stock && !shown.trade && <StockCard symbol={shown.stock} />}
        <p className="mt-4 text-sm text-muted">{shown.time}</p>

        <div className="mt-4 flex gap-5 border-y border-border py-3 text-sm">
          <span>
            <span className="font-semibold tabular-nums">{replies.length}</span> <span className="text-muted">{replies.length === 1 ? "Reply" : "Replies"}</span>
          </span>
          {!mine && (
            <span>
              <span className="font-semibold tabular-nums">{reposts}</span> <span className="text-muted">{reposts === 1 ? "Repost" : "Reposts"}</span>
            </span>
          )}
          <span>
            <span className="font-semibold tabular-nums">{likes}</span> <span className="text-muted">{likes === 1 ? "Like" : "Likes"}</span>
          </span>
        </div>

        <div className="flex items-center justify-around border-b border-border py-2 text-muted">
          <label htmlFor="reply-box" aria-label="Reply" className="cursor-pointer rounded-full p-2 hover:bg-surface-raised hover:text-foreground">
            <MessageCircle className="size-5" />
          </label>
          {!mine && (
            <button
              type="button"
              aria-pressed={reposted}
              aria-label="Repost"
              onClick={() => toggleRepost(shown.id)}
              className={cn("rounded-full p-2 hover:bg-surface-raised", reposted ? "text-gain" : "hover:text-foreground")}
            >
              <Repeat2 className="size-5" />
            </button>
          )}
          <button
            type="button"
            aria-pressed={liked}
            aria-label="Like"
            onClick={() => toggleLike(shown.id)}
            className={cn("rounded-full p-2 hover:bg-surface-raised", liked ? "text-loss" : "hover:text-foreground")}
          >
            <Heart className={cn("size-5", liked && "fill-current")} />
          </button>
          {!mine && <SendToChat postId={shown.id} targets={targets} />}
        </div>
      </article>

      <form
        className="flex items-center gap-3 border-b border-border py-3"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <MyAvatar size="size-10 text-sm" />
        <input
          id="reply-box"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Post your reply"
          aria-label="Post your reply"
          className="h-10 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-subtle"
        />
        <button
          type="submit"
          disabled={!text.trim()}
          className="shrink-0 rounded-full bg-foreground px-4 py-1.5 text-sm font-semibold text-background disabled:opacity-40"
        >
          Reply
        </button>
      </form>

      <ReplyList replies={replies} parentHandle={shown.handle} onOpen={open} likes={data.likes} />
    </div>
  );
}

/** A comment with its replies, from the sample data or made on this device. */
type Thread = {
  id: string;
  author: string;
  handle?: string;
  text: string;
  time: string;
  likes: number;
  replies: Thread[];
};

/** Builds the post's comment tree: sample replies, then yours, nested where they answer a comment. */
function buildThread(post: FeedPost, mine: MyComment[]): Thread[] {
  const fromSample = (r: SampleReply, id: string): Thread => ({
    id,
    author: r.author,
    handle: handleFor(r.author),
    text: r.text,
    time: r.time,
    likes: r.likes ?? 0,
    replies: (r.replies ?? []).map((c, i) => fromSample(c, `${id}.${i}`)),
  });
  const top = (post.replies ?? []).map((r, i) => fromSample(r, `${post.id}~${i}`));
  const own = mine.filter((c) => c.postId === post.id);
  const byId = new Map<string, Thread>();
  const walk = (list: Thread[]) => list.forEach((n) => (byId.set(n.id, n), walk(n.replies)));
  walk(top);
  // Oldest first, so a reply to your own comment finds its parent already placed.
  for (const c of [...own].sort((x, y) => x.at - y.at)) {
    const node: Thread = { id: c.id, author: "You", handle: "you", text: c.text, time: timeLabel(c.at), likes: 0, replies: [] };
    byId.set(c.id, node);
    const parent = c.replyTo ? byId.get(c.replyTo) : undefined;
    (parent ? parent.replies : top).push(node);
  }
  return top;
}

function findNode(list: Thread[], id: string): Thread | undefined {
  for (const n of list) {
    if (n.id === id) return n;
    const hit = findNode(n.replies, id);
    if (hit) return hit;
  }
}

function countAll(list: Thread[]): number {
  return list.reduce((sum, n) => sum + 1 + countAll(n.replies), 0);
}

/** Replies as rows; tapping one opens it with its own replies. */
function ReplyList({
  replies,
  parentHandle,
  onOpen,
  likes,
}: {
  replies: Thread[];
  parentHandle: string;
  onOpen: (id: string) => void;
  likes: Record<string, boolean>;
}) {
  if (!replies.length) return <p className="py-10 text-center text-sm text-muted">No replies yet. Be the first.</p>;
  return (
    <ul className="divide-y divide-border">
      {replies.map((r) => {
        const liked = !!likes[r.id];
        const n = countAll(r.replies);
        return (
          <li key={r.id}>
            <div
              role="button"
              tabIndex={0}
              aria-label={`Open ${r.author}'s reply`}
              onClick={(e) => {
                // Links and buttons inside the row keep their own job.
                if ((e.target as HTMLElement).closest("a,button")) return;
                onOpen(r.id);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && e.target === e.currentTarget) onOpen(r.id);
              }}
              className="-mx-2 flex cursor-pointer gap-3 rounded-xl px-2 py-3.5 hover:bg-surface-raised"
            >
              <Face name={r.author} handle={r.handle} size="size-10 text-sm" />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-baseline gap-x-1.5 text-sm">
                  {r.handle ? (
                    <Link href={`/people/${r.handle}`} className="font-semibold hover:underline">
                      {r.author}
                    </Link>
                  ) : (
                    <span className="font-semibold">{r.author}</span>
                  )}
                  <span className="text-muted">
                    {r.handle ? `@${r.handle} · ` : ""}
                    {r.time}
                  </span>
                </p>
                <p className="text-xs text-muted">Replying to @{parentHandle}</p>
                <div className="[&>p]:mt-1 [&>p]:leading-snug">
                  <PostText text={r.text} />
                </div>
                <div className="mt-2 flex items-center gap-6 text-xs text-muted">
                  <button
                    type="button"
                    onClick={() => onOpen(r.id)}
                    aria-label={`Replies (${n})`}
                    className="flex items-center gap-1.5 hover:text-foreground"
                  >
                    <MessageCircle className="size-4" /> {n}
                  </button>
                  <button
                    type="button"
                    aria-pressed={liked}
                    aria-label="Like"
                    onClick={() => toggleLike(r.id)}
                    className={cn("flex items-center gap-1.5", liked ? "text-loss" : "hover:text-foreground")}
                  >
                    <Heart className={cn("size-4", liked && "fill-current")} /> {r.likes + (liked ? 1 : 0)}
                  </button>
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** One comment opened on its own: what it answers above, then a reply box and its replies. */
function CommentView({
  post,
  trail,
  onBack,
  onJump,
  onOpen,
  likes,
}: {
  post: FeedPost;
  trail: Thread[];
  onBack: () => void;
  onJump: (depth: number) => void;
  onOpen: (id: string) => void;
  likes: Record<string, boolean>;
}) {
  const [text, setText] = useState("");
  const c = trail.at(-1)!;
  const above: { name: string; handle?: string; text: string; time: string; depth: number }[] = [
    { name: post.author, handle: post.handle, text: post.text, time: post.time, depth: 0 },
    ...trail.slice(0, -1).map((t, i) => ({ name: t.author, handle: t.handle, text: t.text, time: t.time, depth: i + 1 })),
  ];
  const liked = !!likes[c.id];
  const n = countAll(c.replies);
  const send = () => {
    if (!text.trim()) return;
    addComment(post.id, text.trim(), c.id);
    setText("");
  };
  return (
    <div className="max-w-2xl">
      <div className="mb-2 flex items-center gap-4">
        <button type="button" onClick={onBack} aria-label="Back" className="-ml-2 rounded-full p-2 hover:bg-surface-raised">
          <ArrowLeft className="size-5" />
        </button>
        <h1 className="text-lg font-semibold">Reply</h1>
      </div>

      {/* What this comment answers, oldest first; tap one to go back to it. */}
      <ol>
        {above.map((a) => (
          <li key={a.depth}>
            <button
              type="button"
              onClick={() => onJump(a.depth)}
              className="-mx-2 flex w-[calc(100%+1rem)] gap-3 rounded-xl px-2 pt-2 text-left hover:bg-surface-raised"
            >
              <div className="flex flex-col items-center">
                {a.handle === "you" ? <MyAvatar size="size-8 text-xs" /> : <Avatar name={a.name} size="size-8 text-xs" />}
                <span aria-hidden className="mt-1 w-0.5 flex-1 rounded-full bg-border" />
              </div>
              <div className="min-w-0 flex-1 pb-3">
                <p className="text-sm">
                  <span className="font-semibold">{a.name}</span> <span className="text-muted">· {a.time}</span>
                </p>
                <p className="line-clamp-2 text-sm text-muted">{a.text}</p>
              </div>
            </button>
          </li>
        ))}
      </ol>

      <article className="pt-1">
        <div className="flex items-center gap-3">
          <Face name={c.author} handle={c.handle} size="size-12 text-base" />
          <div className="min-w-0 flex-1">
            {c.handle ? (
              <Link href={`/people/${c.handle}`} className="block truncate font-semibold hover:underline">
                {c.author}
              </Link>
            ) : (
              <p className="truncate font-semibold">{c.author}</p>
            )}
            {c.handle && <p className="truncate text-sm text-muted">@{c.handle}</p>}
          </div>
        </div>
        <div className="mt-3 [&_p]:text-[17px] [&_p]:leading-relaxed">
          <PostText text={c.text} />
        </div>
        <p className="mt-4 text-sm text-muted">{c.time}</p>
        <div className="mt-4 flex items-center justify-between border-y border-border py-2 text-sm">
          <span className="px-1">
            <span className="font-semibold tabular-nums">{n}</span> <span className="text-muted">{n === 1 ? "Reply" : "Replies"}</span>
          </span>
          <button
            type="button"
            aria-pressed={liked}
            aria-label="Like"
            onClick={() => toggleLike(c.id)}
            className={cn("flex items-center gap-1.5 rounded-full px-3 py-1.5 hover:bg-surface-raised", liked ? "text-loss" : "text-muted hover:text-foreground")}
          >
            <Heart className={cn("size-5", liked && "fill-current")} />
            <span className="tabular-nums">{c.likes + (liked ? 1 : 0)}</span>
          </button>
        </div>
      </article>

      <form
        className="flex items-center gap-3 border-b border-border py-3"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <MyAvatar size="size-10 text-sm" />
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={`Reply to ${c.author === "You" ? "your comment" : c.author.split(" ")[0]}`}
          aria-label="Write a reply"
          className="h-10 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-subtle"
        />
        <button
          type="submit"
          disabled={!text.trim()}
          className="shrink-0 rounded-full bg-foreground px-4 py-1.5 text-sm font-semibold text-background disabled:opacity-40"
        >
          Reply
        </button>
      </form>

      <ReplyList replies={c.replies} parentHandle={c.handle ?? c.author} onOpen={onOpen} likes={likes} />
    </div>
  );
}
