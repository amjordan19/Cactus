"use client";

import { handleFor } from "@/lib/people";

import Link from "next/link";

import { useState } from "react";
import { Heart, MessageCircle, Repeat2 } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  addComment,
  timeLabel,
  toggleLike,
  toggleRepost,
  useLocalData,
} from "@/lib/local-store";
import { SendToChat } from "./send-to-chat";

type Reply = { author: string; text: string; time: string };
type Target = { id: string; name: string; kind: "club" | "dm" };

/** Reply, repost, like and send under a post, with the replies below. */
export function PostActions({
  postId,
  likes,
  reposts = 0,
  replies = [],
  targets,
  canRepost = true,
  href,
  expanded = false,
}: {
  postId: string;
  likes: number;
  reposts?: number;
  replies?: Reply[];
  /** Chats the post can be sent to. Left out for your own posts for now. */
  targets?: Target[];
  canRepost?: boolean;
  /** The post's own page: the comment button goes there. */
  href?: string;
  /** On the post's own page: comments always shown, with the box to add one. */
  expanded?: boolean;
}) {
  const data = useLocalData();
  const mine = data.comments.filter((c) => c.postId === postId && !c.replyTo);
  const liked = !!data.likes[postId];
  const reposted = data.posts.some((p) => p.repostOf === postId);
  const [toggled, setOpen] = useState(false);
  const open = expanded || toggled;
  const [text, setText] = useState("");
  const all = [
    ...replies,
    ...mine.map((c) => ({
      author: "You",
      text: c.text,
      time: timeLabel(c.at),
    })),
  ];

  return (
    <>
      <div className="mt-3 flex max-w-sm items-center justify-between text-xs text-muted">
        {href && !expanded ? (
          <Link
            href={href}
            aria-label={`Comments (${all.length})`}
            className="flex items-center gap-1.5 hover:text-foreground"
          >
            <MessageCircle className="size-4" /> {all.length}
          </Link>
        ) : (
          <button
            type="button"
            aria-expanded={open}
            aria-label={`Comments (${all.length})`}
            onClick={() => !expanded && setOpen((o) => !o)}
            className={cn(
              "flex items-center gap-1.5 hover:text-foreground",
              open && "text-foreground",
            )}
          >
            <MessageCircle className="size-4" /> {all.length}
          </button>
        )}
        {canRepost && (
          <button
            type="button"
            aria-pressed={reposted}
            aria-label="Repost"
            onClick={() => toggleRepost(postId)}
            className={cn(
              "flex items-center gap-1.5",
              reposted ? "font-semibold text-gain" : "hover:text-foreground",
            )}
          >
            <Repeat2 className="size-4" /> {reposts + (reposted ? 1 : 0)}
          </button>
        )}
        <button
          type="button"
          aria-pressed={liked}
          aria-label="Like"
          onClick={() => toggleLike(postId)}
          className={cn(
            "flex items-center gap-1.5",
            liked ? "font-semibold text-loss" : "hover:text-foreground",
          )}
        >
          <Heart className={cn("size-4", liked && "fill-current")} />{" "}
          {likes + (liked ? 1 : 0)}
        </button>
        {targets ? (
          <SendToChat postId={postId} targets={targets} />
        ) : (
          <span className="w-12" />
        )}
      </div>
      {open && (
        <div
          className={cn(
            "mt-3 space-y-2.5 border-t border-border pt-3",
            expanded && "mt-4 space-y-4 pt-4",
          )}
        >
          {expanded && (
            <h2 className="text-sm font-semibold">
              {all.length ? `Comments (${all.length})` : "No comments yet"}
            </h2>
          )}
          {all.map((r, i) => {
            const handle = r.author === "You" ? "you" : handleFor(r.author);
            return (
              <div key={i} className="text-sm">
                {handle ? (
                  <Link
                    href={`/people/${handle}`}
                    className="font-semibold hover:underline"
                  >
                    {r.author}
                  </Link>
                ) : (
                  <span className="font-semibold">{r.author}</span>
                )}{" "}
                <span className="text-xs text-subtle">{r.time}</span>
                <p className="mt-0.5">{r.text}</p>
              </div>
            );
          })}
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!text.trim()) return;
              addComment(postId, text.trim());
              setText("");
            }}
          >
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={expanded ? "Add a comment" : "Reply"}
              aria-label="Add a comment"
              className="h-9 min-w-0 flex-1 rounded-full border border-border-strong bg-surface px-3.5 text-sm"
            />
            <button
              type="submit"
              disabled={!text.trim()}
              className="rounded-full bg-navy px-3.5 text-sm font-semibold text-white disabled:opacity-40 dark:bg-foreground dark:text-black"
            >
              Post
            </button>
          </form>
        </div>
      )}
    </>
  );
}
