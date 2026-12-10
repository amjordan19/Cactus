"use client";

import { useState } from "react";
import { Heart, MessageCircle, Repeat2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { addComment, timeLabel, toggleLike, toggleRepost, useLocalData } from "@/lib/local-store";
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
}: {
  postId: string;
  likes: number;
  reposts?: number;
  replies?: Reply[];
  /** Chats the post can be sent to. Left out for your own posts for now. */
  targets?: Target[];
  canRepost?: boolean;
}) {
  const data = useLocalData();
  const mine = data.comments.filter((c) => c.postId === postId);
  const liked = !!data.likes[postId];
  const reposted = data.posts.some((p) => p.repostOf === postId);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const all = [...replies, ...mine.map((c) => ({ author: "You", text: c.text, time: timeLabel(c.at) }))];

  return (
    <>
      <div className="mt-3 flex max-w-sm items-center justify-between text-xs text-muted">
        <button
          type="button"
          aria-expanded={open}
          aria-label={`Comments (${all.length})`}
          onClick={() => setOpen((o) => !o)}
          className={cn("flex items-center gap-1.5 hover:text-foreground", open && "text-foreground")}
        >
          <MessageCircle className="size-4" /> {all.length}
        </button>
        {canRepost && (
          <button
            type="button"
            aria-pressed={reposted}
            aria-label="Repost"
            onClick={() => toggleRepost(postId)}
            className={cn("flex items-center gap-1.5", reposted ? "font-semibold text-gain" : "hover:text-foreground")}
          >
            <Repeat2 className="size-4" /> {reposts + (reposted ? 1 : 0)}
          </button>
        )}
        <button
          type="button"
          aria-pressed={liked}
          aria-label="Like"
          onClick={() => toggleLike(postId)}
          className={cn("flex items-center gap-1.5", liked ? "font-semibold text-loss" : "hover:text-foreground")}
        >
          <Heart className={cn("size-4", liked && "fill-current")} /> {likes + (liked ? 1 : 0)}
        </button>
        {targets ? <SendToChat postId={postId} targets={targets} /> : <span className="w-12" />}
      </div>
      {open && (
        <div className="mt-3 space-y-2.5 border-t border-border pt-3">
          {all.map((r, i) => (
            <div key={i} className="text-sm">
              <span className="font-semibold">{r.author}</span> <span className="text-xs text-subtle">{r.time}</span>
              <p className="mt-0.5">{r.text}</p>
            </div>
          ))}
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
              placeholder="Reply"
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
