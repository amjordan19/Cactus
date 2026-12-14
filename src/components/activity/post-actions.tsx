"use client";

import { handleFor } from "@/lib/people";

import Link from "next/link";

import { useState } from "react";
import { Heart, MessageCircle, Repeat2, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { saveDraft } from "@/components/proposals/proposal-form";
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

/** One action under a post: a soft pill that lights up on hover. */
const chip = "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 transition-colors hover:bg-surface-raised hover:text-foreground";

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
  symbol,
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
  /** The stock the post is about: adds "Propose" to take it to a club vote. */
  symbol?: string;
}) {
  const router = useRouter();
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
      <div className="mt-3 flex items-center gap-1 text-xs font-semibold text-muted">
        {href && !expanded ? (
          <Link href={href} aria-label={`Comments (${all.length})`} className={chip}>
            <MessageCircle className="size-4" /> {all.length}
          </Link>
        ) : (
          <button
            type="button"
            aria-expanded={open}
            aria-label={`Comments (${all.length})`}
            onClick={() => !expanded && setOpen((o) => !o)}
            className={cn(chip, open && "text-foreground")}
          >
            <MessageCircle className="size-4" /> {all.length}
          </button>
        )}
        <button
          type="button"
          aria-pressed={liked}
          aria-label="Like"
          onClick={() => toggleLike(postId)}
          className={cn(chip, liked && "bg-loss/10 text-loss hover:bg-loss/15 hover:text-loss")}
        >
          <Heart className={cn("size-4", liked && "fill-current")} /> {likes + (liked ? 1 : 0)}
        </button>
        {canRepost && (
          <button
            type="button"
            aria-pressed={reposted}
            aria-label="Repost"
            onClick={() => toggleRepost(postId)}
            className={cn(chip, reposted && "bg-gain/10 text-gain hover:bg-gain/15 hover:text-gain")}
          >
            <Repeat2 className="size-4" /> {reposts + (reposted ? 1 : 0)}
          </button>
        )}
        {targets && (
          <div className={cn(chip, "p-0 [&>button]:px-2.5 [&>button]:py-1.5")}>
            <SendToChat postId={postId} targets={targets} />
          </div>
        )}
        {symbol && (
          <button
            type="button"
            onClick={() => {
              saveDraft({ symbol, action: "Buy" });
              router.push("/proposals/new");
            }}
            aria-label={`Propose ${symbol} to a club`}
            className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-full bg-navy/[0.07] px-3 py-1.5 whitespace-nowrap text-navy transition-colors hover:bg-navy/[0.12] dark:bg-surface-raised dark:text-foreground"
          >
            <Users className="size-3.5" /> Propose
          </button>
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
