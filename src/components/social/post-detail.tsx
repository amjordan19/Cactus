"use client";

import { Clean } from "@/components/ui/clean";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ChevronRight, Heart, MessageCircle, Repeat2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { addComment, deleteComment, deletePost, timeLabel, toggleFollow, toggleLike, toggleRepost, useLocalData } from "@/lib/local-store";
import type { MyComment } from "@/lib/local-store";
import { defaultFollows, handleFor } from "@/lib/people";
import { tradeQuote, type FeedPost, type SampleReply } from "@/lib/sample-feed";
import { instruments } from "@/lib/sample-market";
import { findInCatalog } from "@/lib/catalog";
import { getNews } from "@/lib/sample-news";
import { NewsCard } from "@/components/news/news-card";
import { PostText, TradeCard } from "@/components/activity/feed-list-parts";
import { SendToChat } from "@/components/activity/send-to-chat";
import { MyAvatar } from "@/components/settings/account-settings";
import { StockLogo } from "@/components/stocks/stock-logo";
import { Avatar } from "./social-feed";
import { isServerId, serverPost, serverThread, useSocial, type SocialState } from "@/lib/social-server";
import { postTickers } from "./post-card";
import { PctBadge, SentimentPill } from "./social-bits";
import { ConfirmDelete } from "./confirm-delete";
import { MoreMenu } from "./more-menu";

type Target = { id: string; name: string; kind: "club" | "dm" };

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
/** One action under a post: a soft pill that lights up on hover. */
const chip = "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 transition-colors hover:bg-surface-raised hover:text-foreground";
/** Replies shown inline under a post before "Continue this thread". */
const INLINE_DEPTH = 2;

/** A person's picture, linking to their profile. */
function Face({ name, handle, photo, size }: { name: string; handle?: string; photo?: string; size: string }) {
  const face = handle === "you" ? <MyAvatar size={size} /> : <Avatar name={name} photo={photo} size={size} />;
  return handle ? (
    <Link href={`/people/${handle}`} aria-label={`${name}'s profile`} className="shrink-0 rounded-full hover:opacity-90">
      {face}
    </Link>
  ) : (
    face
  );
}

/**
 * One post on its own page. The stock leads: how it has moved since the post
 * went up, then the post, its actions, a reply box and the conversation with
 * replies nested under what they answer. Tapping a reply opens it on its own.
 */
export function PostDetail({ id, post, targets }: { id: string; post: FeedPost | null; targets: Target[] }) {
  const data = useLocalData();
  const social = useSocial();
  const router = useRouter();
  // The comments opened on top of the post, outermost first.
  const [focus, setFocus] = useState<string[]>([]);
  // Your own posts live on this device, so they're looked up here.
  const own = data.posts.find((p) => p.id === id && !p.repostOf);
  const fromServer = isServerId(id) ? serverPost(social, id) : null;
  const shown: FeedPost | null =
    post ??
    fromServer ??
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
          sentiment: own.sentiment,
          likes: 0,
          reposts: 0,
          comments: 0,
        }
      : null);

  const back = (
    <div className="mb-3 flex items-center gap-4">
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
        <p className="py-10 text-center text-sm text-muted">{isServerId(id) && !social.ready ? "Loading…" : "This post isn't available."}</p>
      </div>
    );

  const mine = shown.handle === "you";
  const follows = data.follows ?? defaultFollows;
  const following = follows.includes(shown.handle);
  const liked = !!data.likes[shown.id];
  const reposted = data.posts.some((p) => p.repostOf === shown.id);
  const likes = shown.likes + (liked ? 1 : 0);
  const reposts = shown.reposts + (reposted ? 1 : 0);
  const tree = buildThread(shown, data.comments, social);
  const trail = focus.map((cid) => findNode(tree, cid)).filter((n): n is Thread => !!n);
  const focused = trail.at(-1);
  const total = countAll(tree);
  const news = shown.news ?? getNews(shown.newsId);
  const tickers = postTickers(shown);
  const main = tickers[0];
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

      <article className="border-b border-border">
        {main && <StockLine symbol={main} others={tickers.slice(1)} />}

        <div className="py-4">
          <div className="flex items-center gap-3">
            <Face name={shown.author} handle={shown.handle} photo={shown.photo} size="size-11 text-base" />
            <div className="min-w-0 flex-1">
              <Link href={`/people/${shown.handle}`} className="block truncate font-semibold hover:underline">
                {shown.author}
              </Link>
              <SentimentPill sentiment={shown.sentiment} className="mt-1" />
            </div>
            {!mine && (
              <button
                type="button"
                onClick={() => toggleFollow(shown.handle, follows)}
                aria-pressed={following}
                className={cn(
                  "shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold transition",
                  following ? "border border-border hover:bg-surface-raised" : "bg-accent text-accent-foreground hover:brightness-110",
                )}
              >
                {following ? "Following" : "Follow"}
              </button>
            )}
          </div>
          <div className="mt-3 [&_p]:text-[17px] [&_p]:leading-relaxed">
            <PostText text={shown.text} />
          </div>
          {news && <NewsCard item={news} />}
          {shown.trade && <TradeCard trade={shown.trade} />}
          <p className="mt-3 text-sm text-muted">
            {shown.time}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-0.5 border-t border-border pt-3 text-sm font-semibold text-muted">
            <label htmlFor="reply-box" className={cn(chip, "cursor-pointer")}>
              <MessageCircle className="size-[18px]" /> {total}
            </label>
            <button
              type="button"
              aria-pressed={liked}
              aria-label="Like"
              onClick={() => toggleLike(shown.id)}
              className={cn(chip, liked && "bg-loss/10 text-loss hover:bg-loss/15 hover:text-loss")}
            >
              <Heart className={cn("size-[18px]", liked && "fill-current")} /> {likes}
            </button>
            {!mine && (
              <button
                type="button"
                aria-pressed={reposted}
                aria-label="Repost"
                onClick={() => toggleRepost(shown.id)}
                className={cn(chip, reposted && "bg-gain/10 text-gain hover:bg-gain/15 hover:text-gain")}
              >
                <Repeat2 className="size-[18px]" /> {reposts}
              </button>
            )}
            {!mine && (
              <div className={cn(chip, "p-0 [&>button]:px-2.5 [&>button]:py-1.5")}>
                <SendToChat postId={shown.id} targets={targets} />
              </div>
            )}
            {mine && (
              <ConfirmDelete
                what="post"
                className="ml-auto"
                onDelete={() => {
                  deletePost(shown.id);
                  router.push("/social");
                }}
              />
            )}
            {!mine && shown.server && <MoreMenu kind="post" target={shown.id} person={{ handle: shown.handle, name: shown.author }} className="ml-auto" />}
          </div>
        </div>
      </article>

      <ReplyBox id="reply-box" placeholder={mine ? "Add to your post" : `Reply to ${shown.author.split(" ")[0]}`} onSend={(t) => addComment(shown.id, t)} />

      <h2 className="mt-6 mb-1 text-sm font-semibold text-muted">
        {total ? `Conversation · ${total} ${total === 1 ? "reply" : "replies"}` : "Conversation"}
      </h2>
      <ThreadList replies={tree} depth={0} onOpen={open} likes={data.likes} />
    </div>
  );
}

/** The stock a post is about, in one line: price and today's move, linking to its page. */
function StockLine({ symbol, others }: { symbol: string; others: string[] }) {
  const q = tradeQuote(symbol);
  const name = instruments[symbol]?.name ?? findInCatalog(symbol)?.name ?? symbol;
  return (
    <div className="flex items-center gap-2 rounded-xl bg-surface-raised px-3 py-2">
      <Link href={`/stocks/${symbol}`} className="flex min-w-0 flex-1 items-center gap-2.5 hover:opacity-80">
        <StockLogo symbol={symbol} className="size-8! text-[8px]" />
        <span className="text-sm font-bold tracking-tight">${symbol}</span>
        <span className="min-w-0 truncate text-xs text-muted">{name}</span>
      </Link>
      {others.slice(0, 2).map((t) => (
        <Link key={t} href={`/stocks/${t}`} className="hidden rounded-full border border-border px-2 py-0.5 text-xs font-semibold hover:border-border-strong sm:inline">
          ${t}
        </Link>
      ))}
      <span className="tabular text-sm font-semibold">{usd.format(q.price)}</span>
      <PctBadge pct={q.pct} />
    </div>
  );
}

function ReplyBox({ id, placeholder, onSend }: { id?: string; placeholder: string; onSend: (text: string) => void }) {
  const [text, setText] = useState("");
  return (
    <form
      className="mt-3 flex items-center gap-2.5 rounded-full border border-border bg-surface py-1.5 pr-1.5 pl-2 focus-within:border-accent"
      onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim()) return;
        onSend(text.trim());
        setText("");
      }}
    >
      <MyAvatar size="size-8 text-xs" />
      <input
        id={id}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder}
        aria-label="Write a reply"
        className="h-9 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-subtle"
      />
      <button
        type="submit"
        disabled={!text.trim()}
        className="shrink-0 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground transition disabled:opacity-35"
      >
        Reply
      </button>
    </form>
  );
}

/** A comment with its replies, from the sample data or made on this device. */
type Thread = {
  id: string;
  author: string;
  handle?: string;
  photo?: string;
  text: string;
  time: string;
  likes: number;
  replies: Thread[];
};

/**
 * Builds the post's comment tree: sample replies, then yours, nested where
 * they answer a comment. A server post's comments (everyone's, yours
 * included) all come from the server.
 */
function buildThread(post: FeedPost, mine: MyComment[], social: SocialState): Thread[] {
  const fromSample = (r: SampleReply, synthetic: string): Thread => {
    const id = r.id ?? synthetic;
    return {
      id,
      author: r.author,
      handle: r.handle ?? handleFor(r.author),
      photo: r.photo,
    text: r.text,
    time: r.time,
    likes: r.likes ?? 0,
      replies: (r.replies ?? []).map((c, i) => fromSample(c, `${id}.${i}`)),
    };
  };
  if (post.server) return serverThread(social, post.id).map((r, i) => fromSample(r, `${post.id}~${i}`));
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

/**
 * The conversation: each reply with its own replies nested under it on a thin
 * guide line. Past a couple of levels, "Continue this thread" opens the reply.
 * Tapping any reply opens it on its own, where you can answer it.
 */
function ThreadList({
  replies,
  depth,
  onOpen,
  likes,
}: {
  replies: Thread[];
  depth: number;
  onOpen: (id: string) => void;
  likes: Record<string, boolean>;
}) {
  if (!replies.length)
    return depth === 0 ? (
      <p className="rounded-card border border-dashed border-border px-5 py-8 text-center text-sm text-muted">No replies yet.</p>
    ) : null;
  return (
    <ul className={cn(depth > 0 && "ml-4 border-l-2 border-border pl-3")}>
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
                if ((e.target as HTMLElement).closest("a,button,[data-keep]")) return;
                onOpen(r.id);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && e.target === e.currentTarget) onOpen(r.id);
              }}
              className="-mx-2 flex cursor-pointer gap-2.5 rounded-xl px-2 pt-3 pb-1.5 hover:bg-surface-raised/70"
            >
              <Face name={r.author} handle={r.handle} photo={r.photo} size="size-8 text-xs" />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-x-1.5 text-sm">
                  {r.handle ? (
                    <Link href={`/people/${r.handle}`} className="font-semibold hover:underline">
                      {r.author}
                    </Link>
                  ) : (
                    <span className="font-semibold">{r.author}</span>
                  )}
                  <span className="text-xs text-subtle">{r.time}</span>
                </p>
                <div className="[&>p]:mt-0.5 [&>p]:leading-snug">
                  <PostText text={r.text} />
                </div>
                <div className="mt-1 -ml-2 flex items-center gap-1 text-xs font-semibold text-muted">
                  <button type="button" onClick={() => onOpen(r.id)} className={cn(chip, "px-2 py-1")}>
                    <MessageCircle className="size-3.5" /> {n ? n : "Reply"}
                  </button>
                  <button
                    type="button"
                    aria-pressed={liked}
                    aria-label="Like"
                    onClick={() => toggleLike(r.id)}
                    className={cn(chip, "px-2 py-1", liked && "text-loss hover:text-loss")}
                  >
                    <Heart className={cn("size-3.5", liked && "fill-current")} /> {r.likes + (liked ? 1 : 0)}
                  </button>
                  {r.handle === "you" && <ConfirmDelete what="comment" small className="ml-auto" onDelete={() => deleteComment(r.id)} />}
                  {r.handle && r.handle !== "you" && isServerId(r.id) && <MoreMenu kind="comment" target={r.id} person={{ handle: r.handle, name: r.author }} small className="ml-auto" />}
                </div>
              </div>
            </div>
            {r.replies.length > 0 &&
              (depth + 1 < INLINE_DEPTH ? (
                <ThreadList replies={r.replies} depth={depth + 1} onOpen={onOpen} likes={likes} />
              ) : (
                <button
                  type="button"
                  onClick={() => onOpen(r.id)}
                  className="mb-1 ml-4 flex items-center gap-1 border-l-2 border-border py-1 pl-3 text-xs font-semibold text-navy hover:underline dark:text-foreground"
                >
                  Continue this thread ({n}) <ChevronRight className="size-3.5" />
                </button>
              ))}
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
  const c = trail.at(-1)!;
  const main = postTickers(post)[0];
  const above: { name: string; handle?: string; photo?: string; text: string; time: string; depth: number }[] = [
    { name: post.author, handle: post.handle, photo: post.photo, text: post.text, time: post.time, depth: 0 },
    ...trail.slice(0, -1).map((t, i) => ({ name: t.author, handle: t.handle, photo: t.photo, text: t.text, time: t.time, depth: i + 1 })),
  ];
  const liked = !!likes[c.id];
  const n = countAll(c.replies);
  return (
    <div className="max-w-2xl">
      <div className="mb-3 flex items-center gap-4">
        <button type="button" onClick={onBack} aria-label="Back" className="-ml-2 rounded-full p-2 hover:bg-surface-raised">
          <ArrowLeft className="size-5" />
        </button>
        <h1 className="text-lg font-semibold">Reply</h1>
        {main && (
          <Link href={`/stocks/${main}`} className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-xs font-semibold hover:border-border-strong">
            ${main}
          </Link>
        )}
      </div>

      {/* What this comment answers, oldest first; tap one to go back to it. */}
      <ol className="mb-1">
        {above.map((a) => (
          <li key={a.depth}>
            <button
              type="button"
              onClick={() => onJump(a.depth)}
              className="-mx-2 flex w-[calc(100%+1rem)] gap-3 rounded-xl px-2 pt-2 text-left hover:bg-surface-raised/70"
            >
              <div className="flex flex-col items-center">
                {a.handle === "you" ? <MyAvatar size="size-7 text-[10px]" /> : <Avatar name={a.name} photo={a.photo} size="size-7 text-[10px]" />}
                <span aria-hidden className="mt-1 w-0.5 flex-1 rounded-full bg-border" />
              </div>
              <div className="min-w-0 flex-1 pb-3">
                <p className="text-sm">
                  <span className="font-semibold">{a.name}</span> <span className="text-xs text-subtle">{a.time}</span>
                  {a.depth === 0 && <SentimentPill sentiment={post.sentiment} className="ml-1.5 align-middle" />}
                </p>
                <p className="line-clamp-2 text-sm text-muted"><Clean text={a.text} /></p>
              </div>
            </button>
          </li>
        ))}
      </ol>

      <article className="border-b border-border py-4">
        <div className="flex items-center gap-3">
          <Face name={c.author} handle={c.handle} photo={c.photo} size="size-11 text-base" />
          <div className="min-w-0 flex-1">
            {c.handle ? (
              <Link href={`/people/${c.handle}`} className="block truncate font-semibold hover:underline">
                {c.author}
              </Link>
            ) : (
              <p className="truncate font-semibold">{c.author}</p>
            )}
          </div>
          <span className="shrink-0 text-sm text-subtle">{c.time}</span>
        </div>
        <div className="mt-3 [&_p]:text-[17px] [&_p]:leading-relaxed">
          <PostText text={c.text} />
        </div>
        <div className="mt-4 flex items-center gap-1 border-t border-border pt-3 text-sm font-semibold text-muted">
          <label htmlFor="comment-reply" className={cn(chip, "cursor-pointer")}>
            <MessageCircle className="size-[18px]" /> {n}
          </label>
          <button
            type="button"
            aria-pressed={liked}
            aria-label="Like"
            onClick={() => toggleLike(c.id)}
            className={cn(chip, liked && "bg-loss/10 text-loss hover:bg-loss/15 hover:text-loss")}
          >
            <Heart className={cn("size-[18px]", liked && "fill-current")} /> {c.likes + (liked ? 1 : 0)}
          </button>
          {c.handle === "you" && (
            <ConfirmDelete
              what="comment"
              className="ml-auto"
              onDelete={() => {
                deleteComment(c.id);
                onBack();
              }}
            />
          )}
          {c.handle && c.handle !== "you" && isServerId(c.id) && <MoreMenu kind="comment" target={c.id} person={{ handle: c.handle, name: c.author }} className="ml-auto" />}
        </div>
      </article>

      <ReplyBox
        id="comment-reply"
        placeholder={`Reply to ${c.author === "You" ? "your comment" : c.author.split(" ")[0]}`}
        onSend={(t) => addComment(post.id, t, c.id)}
      />

      <h2 className="mt-6 mb-1 text-sm font-semibold text-muted">{n ? `${n} ${n === 1 ? "reply" : "replies"}` : "Replies"}</h2>
      <ThreadList replies={c.replies} depth={0} onOpen={onOpen} likes={likes} />
    </div>
  );
}
