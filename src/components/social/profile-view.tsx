"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, Users } from "lucide-react";
import { cn } from "@/lib/cn";
import { toggleFollow, useLocalData } from "@/lib/local-store";
import { defaultFollows, people, type Person } from "@/lib/people";
import type { FeedPost } from "@/lib/sample-feed";
import { useSession } from "@/lib/session";
import { useBooks } from "@/lib/books";
import { PostActions } from "@/components/activity/post-actions";
import { PostCard } from "./post-card";
import { FollowTicker } from "./follow-ticker";
import { Avatar } from "./social-feed";
import { MyAvatar } from "@/components/settings/account-settings";
import { feedPostOf, fetchProfile, followCounts, profileByHandle, serverPost, useSocial } from "@/lib/social-server";
import { useEffect } from "react";

type Target = { id: string; name: string; kind: "club" | "dm" };

/** Someone's profile: who they are, Follow, and their posts. Clubs stay private; "you" also sees yours. */
export function ProfileView({ person, posts, targets }: { person: Person; posts: FeedPost[]; targets: Target[] }) {
  const data = useLocalData();
  const session = useSession();
  const books = useBooks();
  const social = useSocial();
  const me = person.handle === "you";
  // Someone with a real account (not a sample person): their profile comes from the server.
  const real = person.remote ? profileByHandle(social, person.handle) : undefined;
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    if (person.remote && social.ready && !real) void fetchProfile(person.handle).then((p) => setMissing(!p));
  }, [person.remote, person.handle, social.ready, real]);
  const counts = real ? followCounts(social, real.id) : social.me && me ? followCounts(social, social.me) : null;
  const follows = data.follows ?? defaultFollows;
  const following = follows.includes(person.handle);
  const mine: FeedPost[] = me
    ? data.posts
        .filter((p) => !p.repostOf)
        .slice()
        .reverse()
        .map((p) => serverPost(social, p.id) ?? { id: p.id, author: "You", handle: "you", time: new Date(p.at).toLocaleDateString("en-US", { month: "short", day: "numeric" }), text: p.text, newsId: p.newsId, news: p.news, stock: p.stock, sentiment: p.sentiment, likes: 0, reposts: 0, comments: 0 })
    : real
      ? social.posts.filter((p) => p.author === real.id && !p.repost_of).map((p) => feedPostOf(social, p))
      : posts;
  const clubs = me ? books.clubs.map((c) => ({ slug: c.slug, name: c.name })) : person.clubs;
  const name = me ? (session?.name ?? "You") : (real?.name ?? person.name);
  const [tab, setTab] = useState<"posts" | "clubs" | "following">("posts");
  const tickers = data.tickerFollows ?? [];

  if (person.remote && !real)
    return (
      <div className="mx-auto max-w-2xl py-16 text-center text-sm text-muted">
        {missing || (!social.me && social.ready) ? "This person isn't on Cactus." : social.me || !social.ready ? "Loading…" : "Sign in to see people on Cactus."}
      </div>
    );

  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/social" className="-ml-1 mb-5 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-foreground">
        <ChevronLeft className="size-4" /> Social
      </Link>
      <header className="flex flex-col items-center text-center">
        {me ? (
          <MyAvatar size="size-20 text-2xl" />
        ) : real?.avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={real.avatar} alt="" className="size-20 rounded-full object-cover" />
        ) : (
          <Avatar name={name} size="size-20 text-2xl" />
        )}
        {/* The full name always shows: it wraps instead of being cut off. */}
        <h1 className="mt-3 text-2xl leading-tight font-semibold tracking-tight break-words [overflow-wrap:anywhere]">{name}</h1>
        <p className="mt-0.5 text-sm text-muted">@{me && session?.handle ? session.handle : person.handle}</p>
        {person.bio && !me && <p className="mt-3 max-w-md text-[15px]">{person.bio}</p>}
        <dl className="mt-4 flex justify-center gap-7 text-sm">
          {[
            ["Posts", mine.length],
            // Following them adds you to their sample count.
            ["Followers", counts ? counts.followers : person.followers + (!me && following ? 1 : 0)],
            ["Following", me ? follows.length + (data.tickerFollows ?? []).length : counts ? counts.following : person.following],
            // Clubs are private: only your own count shows.
            ...(me ? [["Clubs", clubs.length] as const] : []),
          ].map(([label, n]) => (
            <div key={label}>
              <dt className="sr-only">{label}</dt>
              <dd>
                <span className="block text-lg font-semibold tabular-nums">{n}</span>
                <span className="text-muted">{label}</span>
              </dd>
            </div>
          ))}
        </dl>
        <div className="mt-5 grid w-full max-w-md grid-cols-2 gap-2">
          {me ? (
            <Link href="/settings/profile" className="col-span-2 rounded-full border border-border py-2.5 text-sm font-semibold hover:bg-surface-raised">
              Edit profile
            </Link>
          ) : (
            <>
              <button
                type="button"
                onClick={() => toggleFollow(person.handle, follows)}
                aria-pressed={following}
                className={cn(
                  "rounded-full py-2.5 text-sm font-semibold transition",
                  following ? "border border-border hover:bg-surface-raised" : "bg-accent text-accent-foreground hover:brightness-110",
                )}
              >
                {following ? "Following" : "Follow"}
              </button>
              <Link href={`/messages/${person.handle}`} className="rounded-full border border-border py-2.5 text-sm font-semibold hover:bg-surface-raised">
                Message
              </Link>
            </>
          )}
        </div>
      </header>

      {me ? (
      <div role="tablist" className="mt-8 grid grid-cols-3 border-b border-border text-sm font-semibold">
        {(["posts", "clubs", "following"] as const).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={cn("-mb-px border-b-2 py-3", tab === t ? "border-foreground text-foreground" : "border-transparent text-muted hover:text-foreground")}
          >
            {t === "posts" ? "Posts" : t === "clubs" ? "Clubs" : "Following"}
          </button>
        ))}
      </div>
      ) : (
        <h2 className="mt-8 border-b border-border pb-3 text-center text-sm font-semibold">Posts</h2>
      )}

      <div className="mt-4">
        {tab === "following" ? (
          <div className="space-y-6">
            <section>
              <h3 className="mb-2 text-sm font-semibold text-muted">Tickers</h3>
              {tickers.length ? (
                <ul className="divide-y divide-border rounded-card border border-border bg-surface">
                  {tickers.map((t) => (
                    <li key={t} className="flex items-center justify-between gap-3 px-5 py-3">
                      <Link href={`/stocks/${t}`} className="text-sm font-semibold hover:underline">
                        ${t}
                      </Link>
                      <FollowTicker symbol={t} className="px-3 py-1 text-xs" />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-card border border-dashed border-border px-5 py-6 text-center text-sm text-muted">
                  No tickers yet. Follow one from Trending on Social or from a stock&apos;s page.
                </p>
              )}
            </section>
            <section>
              <h3 className="mb-2 text-sm font-semibold text-muted">People</h3>
              {follows.length ? (
                <ul className="divide-y divide-border rounded-card border border-border bg-surface">
                  {follows.map((h) => {
                    const p = people.find((x) => x.handle === h) ?? profileByHandle(social, h);
                    return (
                      <li key={h}>
                        <Link href={`/people/${h}`} className="flex items-center gap-3 px-5 py-3 hover:bg-surface-raised/60">
                          <Avatar name={p?.name ?? h} />
                          <span className="min-w-0">
                            <span className="block text-sm font-semibold">{p?.name ?? h}</span>
                            <span className="block text-xs text-muted">@{h}</span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="rounded-card border border-dashed border-border px-5 py-6 text-center text-sm text-muted">No one yet. Follow people from their profiles.</p>
              )}
            </section>
          </div>
        ) : tab === "clubs" ? (
          clubs.length ? (
            <ul className="divide-y divide-border rounded-card border border-border bg-surface">
              {clubs.map((c) => (
                <li key={c.slug}>
                  {me ? (
                    <Link href={`/clubs/${c.slug}`} className="flex items-center gap-3 px-5 py-3.5 text-sm font-medium hover:bg-surface-raised/60">
                      <Users className="size-4 text-muted" /> {c.name}
                    </Link>
                  ) : (
                    // Someone else's club: you can't open it unless you're a member.
                    <span className="flex items-center gap-3 px-5 py-3.5 text-sm font-medium">
                      <Users className="size-4 text-muted" /> {c.name}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-card border border-dashed border-border px-5 py-8 text-center text-sm text-muted">
              {me ? "You're not in any clubs yet." : "Not in any clubs."}
            </p>
          )
        ) : mine.length ? (
          <ul className="divide-y divide-border border-b border-border">
            {mine.map((p) => (
              <PostCard
                key={p.id}
                post={p}
                href={`/social/post/${p.id}`}
                actions={<PostActions postId={p.id} href={`/social/post/${p.id}`} likes={p.likes} reposts={p.reposts} replies={p.replies} targets={me ? undefined : targets} canRepost={!me} />}
              />
            ))}
          </ul>
        ) : (
          <p className="rounded-card border border-dashed border-border px-5 py-8 text-center text-sm text-muted">
            {me ? "You haven't posted yet." : "No posts yet."}
          </p>
        )}
      </div>
    </div>
  );
}
