"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, Minus, PenLine, Search, TrendingDown, TrendingUp } from "lucide-react";
import { StockLogo } from "@/components/stocks/stock-logo";
import { moodLabel } from "./social-bits";
import { boardRow } from "@/lib/market-board";
import { Spark } from "@/components/portfolio/sections";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
import { cn } from "@/lib/cn";
import { useLocalData } from "@/lib/local-store";
import { ago, othersPosts, serverPost, useLiveAccount, useSocial } from "@/lib/social-server";
import { catalog, findInCatalog } from "@/lib/catalog";
import { defaultFollows, people } from "@/lib/people";
import type { FeedPost } from "@/lib/sample-feed";
import { PostActions } from "@/components/activity/post-actions";
import { PostCard, postTickers } from "./post-card";
import { FollowTicker } from "./follow-ticker";
import { initialsOf, toneOf } from "@/lib/tones";

type Target = { id: string; name: string; kind: "club" | "dm" };

type Row = { key: string; post: FeedPost; at: number; repostedBy?: string; mine?: boolean };

/**
 * Every post on Social: real posts (yours, your reposts and everyone else's
 * from the server), newest first. The sample posts only fill the preview;
 * signed-in accounts see real people only.
 */
function useRows(posts: FeedPost[]): Row[] {
  const data = useLocalData();
  const social = useSocial();
  const live = useLiveAccount();
  const real = [
    ...data.posts
      .slice()
      .reverse()
      .map((p): Row | null => {
        if (p.repostOf) {
          const orig = posts.find((x) => x.id === p.repostOf) ?? serverPost(social, p.repostOf);
          return orig ? { key: p.id, post: orig, at: p.at, repostedBy: "You" } : null;
        }
        return {
          key: p.id,
          at: p.at,
          mine: true,
          post: serverPost(social, p.id) ?? { id: p.id, author: "You", handle: "you", time: ago(p.at), text: p.text, newsId: p.newsId, news: p.news, stock: p.stock, sentiment: p.sentiment, likes: 0, reposts: 0, comments: 0 },
        };
      })
      .filter((r): r is Row => r !== null),
    ...othersPosts(social).map((o, i) => ({ key: `${o.post.id}-${o.repostedBy ?? ""}-${i}`, post: o.post, at: o.at, repostedBy: o.repostedBy })),
  ].sort((a, b) => b.at - a.at);
  return live ? real : [...real, ...posts.map((p) => ({ key: p.id, post: p, at: 0 }))];
}

/** Bullish vs bearish takes per ticker, from posts that picked one. */
function moodsOf(rows: Row[]) {
  const moods = new Map<string, { bull: number; bear: number }>();
  for (const r of rows) {
    const s = r.post.sentiment;
    if (s !== "bull" && s !== "bear") continue;
    for (const t of postTickers(r.post)) {
      const m = moods.get(t) ?? { bull: 0, bear: 0 };
      m[s]++;
      moods.set(t, m);
    }
  }
  return moods;
}

function PostList({ rows, targets }: { rows: Row[]; targets: Target[] }) {
  return (
    <ul className="divide-y divide-border border-y border-border">
      {rows.map((r) => (
        <PostCard
          key={r.key}
          post={r.post}
          repostedBy={r.repostedBy}
          href={`/social/post/${r.post.id}`}
          actions={
            <PostActions
              postId={r.post.id}
              href={`/social/post/${r.post.id}`}
              likes={r.post.likes}
              reposts={r.post.reposts}
              replies={r.post.replies}
              targets={r.mine ? undefined : targets}
              canRepost={!r.mine}
              canDelete={r.mine}
              by={r.mine ? undefined : { handle: r.post.handle, name: r.post.author }}
            />
          }
        />
      ))}
    </ul>
  );
}

/** Social: a stocks-only feed with search, trending tickers and who you follow. */
export function SocialFeed({ posts, targets }: { posts: FeedPost[]; targets: Target[] }) {
  const data = useLocalData();
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<"all" | "following">("all");
  const follows = data.follows ?? defaultFollows;
  const tickerFollows = data.tickerFollows ?? [];

  const rows = useRows(posts);
  const social = useSocial();
  const live = useLiveAccount();

  const trending = useMemo(() => {
    const count = new Map<string, number>();
    for (const r of rows) for (const t of postTickers(r.post)) count.set(t, (count.get(t) ?? 0) + 1);
    return [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [posts, data.posts, social]);

  const list = (rs: Row[]) => <PostList rows={rs} targets={targets} />;

  const query = q.trim().replace(/^\$/, "");
  let body: React.ReactNode;
  if (query) {
    const lq = query.toLowerCase();
    const counts = new Map(trending);
    const tickers = [
      ...new Map(
        [...catalog, ...rows.flatMap((r) => postTickers(r.post).map((symbol) => ({ symbol, name: findInCatalog(symbol)?.name ?? symbol })))]
          .filter((c) => c.symbol.toLowerCase().startsWith(lq) || c.name.toLowerCase().includes(lq))
          .map((c) => [c.symbol, c.name]),
      ),
    ].slice(0, 5);
    const who = [
      ...Object.values(social.profiles)
        .filter((p) => p.id !== social.me)
        .map((p) => ({ handle: p.handle, name: p.name, photo: p.avatar })),
      // The sample people only fill the preview.
      ...(live ? [] : people.map((p) => ({ handle: p.handle, name: p.name, photo: null }))),
    ]
      .filter((p) => p.name.toLowerCase().includes(lq) || p.handle.toLowerCase().includes(lq))
      .slice(0, 5);
    const found = rows.filter((r) => r.post.text.toLowerCase().includes(lq) || postTickers(r.post).some((t) => t.toLowerCase() === lq));
    body = (
      <div className="space-y-8">
        {tickers.length > 0 && (
          <section>
            <h2 className="mb-2 text-sm font-semibold text-muted">Tickers</h2>
            <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
              {tickers.map(([symbol, name]) => (
                <li key={symbol} className="flex items-center gap-2 pr-3">
                  <Link
                    href={`/social/stock/${symbol}`}
                    className="flex min-w-0 flex-1 items-center gap-3 px-5 py-3 text-left hover:bg-surface-raised/60"
                  >
                    <span className="text-sm font-semibold">${symbol}</span>
                    <span className="min-w-0 flex-1 truncate text-sm text-muted">{name}</span>
                    <span className="text-xs text-subtle">{counts.get(symbol) ?? 0} posts</span>
                  </Link>
                  <FollowTicker symbol={symbol} className="px-3 py-1 text-xs" />
                </li>
              ))}
            </ul>
          </section>
        )}
        {who.length > 0 && (
          <section>
            <h2 className="mb-2 text-sm font-semibold text-muted">People</h2>
            <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
              {who.map((p) => (
                <li key={p.handle}>
                  <Link href={`/people/${p.handle}`} className="flex items-center gap-3 px-5 py-3 hover:bg-surface-raised/60">
                    <Avatar name={p.name} photo={p.photo} />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">{p.name}</p>
                      <p className="truncate text-xs text-muted">@{p.handle}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section>
          <h2 className="mb-2 text-sm font-semibold text-muted">Posts</h2>
          {found.length ? (
            list(found)
          ) : (
            <p className="rounded-card border border-dashed border-border px-5 py-6 text-center text-sm text-muted">No posts match “{q.trim()}”.</p>
          )}
        </section>
      </div>
    );
  } else {
    // Following: people you follow, tickers you follow, and your own posts.
    const base =
      tab === "following"
        ? rows.filter(
            (r) => r.mine || r.repostedBy === "You" || follows.includes(r.post.handle) || postTickers(r.post).some((t) => tickerFollows.includes(t)),
          )
        : rows;
    const shown = base;
    body = (
      <>
        {/* Trending: the most talked-about stocks with today's price and line, like Home. How people lean is on each stock's Social page. */}
        <section className="mb-5" aria-label="Trending tickers">
          <h2 className="mb-2.5 flex items-center gap-1.5 text-lg font-semibold tracking-tight">
            <TrendingUp className="size-5 text-gain" /> Trending
          </h2>
          <div className="-mx-6 flex snap-x scroll-px-6 gap-2 overflow-x-auto px-6 py-0.5 [-webkit-tap-highlight-color:transparent] [scrollbar-width:none] sm:mx-0 sm:px-0.5">
            {trending.map(([t]) => {
              const r = boardRow(t, t);
              const up = r.changePct >= 0;
              return (
                <Link
                  key={t}
                  href={`/social/stock/${t}`}
                  className="flex w-32 shrink-0 snap-start flex-col rounded-2xl border border-border bg-surface p-3 text-left transition-colors hover:border-border-strong"
                >
                  <span className="text-sm font-semibold">${t}</span>
                  <span className="tabular text-xs text-muted">{usd.format(r.price)}</span>
                  <Spark values={r.spark} up={up} className="mt-2 h-7 w-full" />
                  <span className={cn("tabular mt-1 text-xs font-semibold", up ? "text-gain" : "text-loss")}>
                    {up ? "+" : "−"}
                    {Math.abs(r.changePct).toFixed(2)}%
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        <div role="tablist" aria-label="Feed" className="mb-3 inline-flex rounded-full bg-surface-raised p-1">
          {(
            [
              ["all", "For you"],
              ["following", "Following"],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={tab === k}
              onClick={() => setTab(k)}
              className={cn(
                "rounded-full px-4 py-1.5 text-sm font-semibold transition-colors",
                tab === k ? "bg-accent text-accent-foreground shadow-sm" : "text-muted hover:text-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>


        {shown.length ? (
          list(shown)
        ) : (
          <p className="rounded-card border border-dashed border-border px-5 py-8 text-center text-sm text-muted">
            Follow people or stocks to see posts here.
          </p>
        )}
      </>
    );
  }

  return (
    <div className="max-w-2xl pb-16">
      <label className="relative mb-6 block">
        <Search className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-subtle" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search posts, people or $tickers"
          aria-label="Search Social"
          className="h-12 w-full rounded-full border border-border bg-surface pr-4 pl-11 text-[15px] outline-none placeholder:text-subtle focus:border-accent"
        />
      </label>
      {body}
      <Link
        href="/social/new"
        aria-label="New post"
        className="fixed right-5 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-30 flex size-14 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-lg transition hover:brightness-110 lg:right-10 lg:bottom-10"
      >
        <PenLine className="size-6" />
      </Link>
    </div>
  );
}

/** Someone's photo, or round initials on a soft tint picked from the name. */
export function Avatar({ name, photo, size = "size-10" }: { name: string; photo?: string | null; size?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  if (photo) return <img src={photo} alt="" className={cn("shrink-0 rounded-full object-cover", size)} />;
  return (
    // The letter's size comes with `size` when given (e.g. "size-20 text-2xl"); small otherwise.
    <span className={cn("flex shrink-0 items-center justify-center rounded-full font-semibold", !/\btext-/.test(size) && "text-sm", size, toneOf(name))}>
      {initialsOf(name)}
    </span>
  );
}

/**
 * One stock on Social: every post about it, how people lean, and Follow.
 * Opened from Trending and from ticker search. Prices stay on the stock page.
 */
export function StockFeed({ symbol, posts, targets }: { symbol: string; posts: FeedPost[]; targets: Target[] }) {
  const rows = useRows(posts).filter((r) => postTickers(r.post).includes(symbol));
  const mood = moodsOf(rows).get(symbol) ?? { bull: 0, bear: 0 };
  const lean = moodLabel(mood.bull, mood.bear);
  const name = findInCatalog(symbol)?.name;
  const quote = boardRow(symbol, symbol);
  const quoteUp = quote.changePct >= 0;
  return (
    <div className="max-w-2xl pb-16">
      <Link href="/social" className="-ml-1 mb-5 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-foreground">
        <ChevronLeft className="size-4" /> Social
      </Link>
      <header className="flex items-center gap-3">
        <StockLogo symbol={symbol} className="size-12" />
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold tracking-tight">${symbol}</h1>
          {name && <p className="truncate text-sm text-muted">{name}</p>}
        </div>
        <div className="text-right">
          <p className="tabular text-xl font-semibold tracking-tight">{usd.format(quote.price)}</p>
          <p className={cn("tabular text-sm font-semibold", quoteUp ? "text-gain" : "text-loss")}>
            {quoteUp ? "+" : "\u2212"}
            {Math.abs(quote.changePct).toFixed(2)}% today
          </p>
        </div>
      </header>

      <div className="mt-4 flex gap-2">
        <FollowTicker symbol={symbol} className="flex-1 justify-center py-2.5" />
        <Link href={`/stocks/${symbol}`} className="flex-1 rounded-full border border-border py-2.5 text-center text-sm font-semibold hover:bg-surface-raised">
          View stock
        </Link>
      </div>

      {/* How people lean: just the side that's ahead, from posts that picked one. */}
      <div className="mt-5 flex items-center gap-3 border-t border-border py-3.5">
        <span
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-full",
            !lean ? "bg-surface-raised text-subtle" : lean.bullish ? "bg-gain/10 text-gain" : "bg-loss/10 text-loss",
          )}
        >
          {!lean ? <Minus className="size-5" /> : lean.bullish ? <TrendingUp className="size-5" /> : <TrendingDown className="size-5" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className={cn("text-[15px] font-semibold", !lean ? "text-muted" : lean.bullish ? "text-gain" : "text-loss")}>
            {lean ? lean.text.replace("bullish", "Bullish").replace("bearish", "Bearish") : "No takes yet"}
          </p>
          <p className="text-xs text-muted">
            {lean ? `From ${mood.bull + mood.bear} ${mood.bull + mood.bear === 1 ? "take" : "takes"} · ` : ""}
            {rows.length} {rows.length === 1 ? "post" : "posts"}
          </p>
        </div>
      </div>

      {rows.length ? (
        <PostList rows={rows} targets={targets} />
      ) : (
        <p className="rounded-card border border-dashed border-border px-5 py-8 text-center text-sm text-muted">No posts about ${symbol} yet. Be the first.</p>
      )}
      <Link
        href="/social/new"
        aria-label="New post"
        className="fixed right-5 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-30 flex size-14 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-lg transition hover:brightness-110 lg:right-10 lg:bottom-10"
      >
        <PenLine className="size-6" />
      </Link>
    </div>
  );
}
