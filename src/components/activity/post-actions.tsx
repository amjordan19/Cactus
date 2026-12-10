"use client";

import { useState } from "react";
import { Heart, MessageCircle } from "lucide-react";
import { addComment, timeLabel, useLocalData } from "@/lib/local-store";
import { SendToChat } from "./send-to-chat";

type Reply = { author: string; text: string; time: string };
type Target = { id: string; name: string; kind: "club" | "dm" };

/** Like, comment and send under a feed post, with the comment thread below. */
export function PostActions({
  postId,
  likes,
  replies = [],
  targets,
}: {
  postId: string;
  likes: number;
  replies?: Reply[];
  /** Chats the post can be sent to. Left out for your own posts for now. */
  targets?: Target[];
}) {
  const mine = useLocalData().comments.filter((c) => c.postId === postId);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const all = [...replies, ...mine.map((c) => ({ author: "You", text: c.text, time: timeLabel(c.at) }))];

  return (
    <>
      <div className="mt-3 flex gap-6 text-xs text-muted">
        <button type="button" title="Liking comes later" className="flex items-center gap-1.5 hover:text-foreground">
          <Heart className="size-4" /> {likes}
        </button>
        <button
          type="button"
          aria-expanded={open}
          aria-label={`Comments (${all.length})`}
          onClick={() => setOpen((o) => !o)}
          className="flex items-center gap-1.5 hover:text-foreground"
        >
          <MessageCircle className="size-4" /> {all.length}
        </button>
        {targets && <SendToChat postId={postId} targets={targets} />}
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
              placeholder="Add a comment"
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
