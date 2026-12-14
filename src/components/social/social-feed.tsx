"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { PenLine, Search, TrendingUp, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { useLocalData } from "@/lib/local-store";
import { catalog, findInCatalog } from "@/lib/catalog";
import { boardRow } from "@/lib/market-board";
import { defaultFollows, people } from "@/lib/people";
import type { FeedPost } from "@/lib/sample-feed";
import { PostActions } from "@/components/activity/post-actions";
import { PostCard, postTickers } from "./post-card";
import { FollowTicker } from "./follow-ticker";

type Target = { id: string; name: string; kind: "club" | "dm" };

function ago(at: number) {
  const m = Math.round((Date.now() - at) / 60000);
  if (m < 1) return "now";
  if (m < 60) return `${m}m`;
  const h = Math.round(m / 60);
  return h < 24 ? `${h}h` : new Date(at).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** Social: a stocks-only feed with search, trending tickers and who you follow. */
export function SocialFeed({ posts, targets }: { posts: FeedPost[]; targets: Target[] }) {
  const data = useLocalData();
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<"all" | "following">("all");
  const [filter, setFilter] = useState<string | null>(null);
  const follows = data.follows ?? defaultFollows;
  const tickerFollows = data.tickerFollows ?? [];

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
          post: { id: p.id, author: "You", handle: "you", time: ago(p.at), text: p.text, newsId: p.newsId, news: p.news, stock: p.stock, sentiment: p.sentiment, likes: 0, reposts: 0, comments: 0 },
        };
      })
      .filter((r): r is Row => r !== null),
    ...posts.map((p) => ({ key: p.id, post: p, at: 0 })),
  ];

  const trending = useMemo(() => {
    const count = new Map<string, number>();
    for (const r of rows) for (const t of postTickers(r.post)) count.set(t, (count.get(t) ?? 0) + 1);
    return [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [posts, data.posts]);

  // Bullish vs bearish takes per ticker, from posts that picked one.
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

  const list = (rs: Row[]) => (
    <ul className="space-y-3">
      {rs.map((r) => (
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
              symbol={postTickers(r.post)[0]}
            />
          }
        />
      ))}
    </ul>
  );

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
    const who = people.filter((p) => p.name.toLowerCase().includes(lq) || p.handle.includes(lq)).slice(0, 5);
    const found = rows.filter((r) => r.post.text.toLowerCase().includes(lq) || postTickers(r.post).some((t) => t.toLowerCase() === lq));
    body = (
      <div className="space-y-8">
        {tickers.length > 0 && (
          <section>
            <h2 className="mb-2 text-sm font-semibold text-muted">Tickers</h2>
            <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
              {tickers.map(([symbol, name]) => (
                <li key={symbol} className="flex items-center gap-2 pr-3">
                  <button
                    type="button"
                    onClick={() => {
                      setFilter(symbol);
                      setQ("");
                    }}
                    className="flex min-w-0 flex-1 items-center gap-3 px-5 py-3 text-left hover:bg-surface-raised/60"
                  >
                    <span className="text-sm font-semibold">${symbol}</span>
                    <span className="min-w-0 flex-1 truncate text-sm text-muted">{name}</span>
                    <span className="text-xs text-subtle">{counts.get(symbol) ?? 0} posts</span>
                  </button>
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
                    <Avatar name={p.name} />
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
    const shown = filter ? base.filter((r) => postTickers(r.post).includes(filter)) : base;
    body = (
      <>
        {/* Trending runs like a ticker tape on the brand navy. Literal hex so themes don't recolor it. */}
        <section className="mb-5 overflow-hidden rounded-card bg-[#11113A] text-white" aria-label="Trending tickers">
          <h2 className="flex items-center gap-1.5 px-4 pt-3.5 text-xs font-bold tracking-[0.12em] text-[#62E862] uppercase">
            <TrendingUp className="size-4" /> Trending on Cactus
          </h2>
          <div className="flex snap-x scroll-px-4 gap-2 overflow-x-auto px-4 pt-2.5 pb-3.5 [-webkit-tap-highlight-color:transparent] [scrollbar-width:none]">
            {trending.map(([t, n]) => {
              const r = boardRow(t, t);
              const up = r.changePct >= 0;
              const mood = moods.get(t) ?? { bull: 0, bear: 0 };
              const takes = mood.bull + mood.bear;
              const bullPct = takes ? Math.round((mood.bull / takes) * 100) : null;
              return (
                <button
                  key={t}
                  type="button"
                  aria-pressed={filter === t}
                  onClick={() => setFilter(filter === t ? null : t)}
                  className={cn(
                    "flex w-[8.5rem] shrink-0 snap-start flex-col rounded-xl px-3 py-2.5 text-left transition-colors",
                    filter === t ? "bg-white/15 ring-1 ring-[#62E862] ring-inset" : "bg-white/[0.06] hover:bg-white/10",
                  )}
                >
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-bold">${t}</span>
                    <span className={cn("tabular text-xs font-semibold", up ? "text-[#62E862]" : "text-[#FF4D4F]")}>
                      {up ? "+" : "−"}
                      {Math.abs(r.changePct).toFixed(2)}%
                    </span>
                  </span>
                  <span className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-white/15" aria-hidden>
                    {takes > 0 && (
                      <>
                        <span className="bg-[#62E862]" style={{ width: `${bullPct}%` }} />
                        <span className="flex-1 bg-[#FF4D4F]" />
                      </>
                    )}
                  </span>
                  <span className="mt-1.5 text-[11px] text-white/60">
                    {bullPct === null ? "No takes yet" : `${bullPct}% bullish`} · {n} {n === 1 ? "post" : "posts"}
                  </span>
                </button>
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

        {filter && (
          <div className="mb-3 flex items-center justify-between gap-3 rounded-xl bg-surface-raised px-4 py-2.5 text-sm">
            <span>
              Posts about <span className="font-semibold">${filter}</span>
            </span>
            <span className="flex items-center gap-3">
              <FollowTicker symbol={filter} className="px-3 py-1 text-xs" />
              <Link href={`/stocks/${filter}`} className="font-semibold hover:underline">
                Stock
              </Link>
              <button type="button" onClick={() => setFilter(null)} aria-label="Clear filter" className="text-muted hover:text-foreground">
                <X className="size-4" />
              </button>
            </span>
          </div>
        )}

        {shown.length ? (
          list(shown)
        ) : (
          <p className="rounded-card border border-dashed border-border px-5 py-8 text-center text-sm text-muted">
            {tab === "following" && !filter
              ? "Follow people from their profiles, or tickers from Trending and stock pages, to see their posts here."
              : `No posts about $${filter} here yet.`}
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
      <p className="mt-4 text-xs text-subtle">Sample posts. What you post, like and reply is saved on this device for now.</p>
      <Link
        href="/social/new"
        aria-label="New post"
        className="fixed right-5 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-30 flex size-14 items-center justify-center rounded-full bg-[#62E862] text-[#11113A] shadow-lg ring-4 ring-background transition hover:brightness-105 lg:right-10 lg:bottom-10"
      >
        <PenLine className="size-6" />
      </Link>
    </div>
  );
}

const tones = ["bg-navy", "bg-[#2F6B4F]", "bg-[#8A3A50]", "bg-[#3D4F8F]", "bg-[#7A5A1F]", "bg-[#5B3D8F]"];
/** A round initial in a color picked from the name. */
export function Avatar({ name, size = "size-10" }: { name: string; size?: string }) {
  const tone = tones[[...name].reduce((a, ch) => a + ch.charCodeAt(0), 0) % tones.length];
  return (
    <span className={cn("flex shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white", size, tone)}>
      {name[0]}
    </span>
  );
}
