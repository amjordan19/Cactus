"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Heart, MessageCircle, Repeat2, Users } from "lucide-react";
import { cn } from "@/lib/cn";
import { addComment, timeLabel, toggleFollow, toggleLike, toggleRepost, useLocalData } from "@/lib/local-store";
import { defaultFollows, handleFor } from "@/lib/people";
import type { FeedPost } from "@/lib/sample-feed";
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
  const replies = [
    ...(shown.replies ?? []),
    ...data.comments.filter((c) => c.postId === shown.id).map((c) => ({ author: "You", text: c.text, time: timeLabel(c.at) })),
  ];
  const news = shown.news ?? getNews(shown.newsId);
  const send = () => {
    if (!text.trim()) return;
    addComment(shown.id, text.trim());
    setText("");
  };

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

      {replies.length ? (
        <ul className="divide-y divide-border">
          {replies.map((r, i) => {
            const handle = r.author === "You" ? "you" : handleFor(r.author);
            return (
              <li key={i} className="flex gap-3 py-3.5">
                <Face name={r.author} handle={handle} size="size-10 text-sm" />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-baseline gap-x-1.5 text-sm">
                    {handle ? (
                      <Link href={`/people/${handle}`} className="font-semibold hover:underline">
                        {r.author}
                      </Link>
                    ) : (
                      <span className="font-semibold">{r.author}</span>
                    )}
                    <span className="text-muted">
                      {handle ? `@${handle} · ` : ""}
                      {r.time}
                    </span>
                  </p>
                  <p className="text-xs text-muted">Replying to @{shown.handle}</p>
                  <p className="mt-1 text-[15px] leading-snug">{r.text}</p>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="py-10 text-center text-sm text-muted">No replies yet. Be the first.</p>
      )}
    </div>
  );
}
