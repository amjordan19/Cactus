"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, Lock, Users } from "lucide-react";
import { cn } from "@/lib/cn";
import { toggleFollow, useLocalData } from "@/lib/local-store";
import { defaultFollows, findPerson, people, type Person } from "@/lib/people";
import type { FeedPost } from "@/lib/sample-feed";
import { useSession } from "@/lib/session";
import { useBooks } from "@/lib/books";
import { PostActions } from "@/components/activity/post-actions";
import { PostCard } from "./post-card";
import { MoreMenu } from "./more-menu";
import { setBlock, useSafety } from "@/lib/safety";
import { FollowLists, type FollowList, type FollowRow } from "./follow-lists";
import { Avatar } from "./social-feed";
import { MyAvatar } from "@/components/settings/account-settings";
import { feedPostOf, fetchProfile, followCounts, profileByHandle, serverPost, useSocial } from "@/lib/social-server";

type Target = { id: string; name: string; kind: "club" | "dm" };

/** Someone's profile: who they are, Follow, and their posts. Clubs stay private; "you" also sees yours. */
export function ProfileView({ person, posts, targets }: { person: Person; posts: FeedPost[]; targets: Target[] }) {
  const data = useLocalData();
  const session = useSession();
  const books = useBooks();
  const social = useSocial();
  const { blocked } = useSafety();
  const me = person.handle === "you";
  // Someone with a real account (not a sample person): their profile comes from the server.
  const real = person.remote ? profileByHandle(social, person.handle) : undefined;
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    if (person.remote && social.ready && !real) void fetchProfile(person.handle).then((p) => setMissing(!p));
  }, [person.remote, person.handle, social.ready, real]);
  const isBlocked = !!real && blocked.some((b) => b.id === real.id);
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
  // A private profile hides its followers, following and clubs from everyone else.
  const hidden = !me && !!real?.private;
  const [tab, setTab] = useState<"posts" | "clubs">("posts");
  const tickers = data.tickerFollows ?? [];
  // The Followers / Following lists open over the profile; the phone's Back closes them.
  const [list, setList] = useState<"followers" | "following" | null>(null);
  useEffect(() => {
    const onPop = () => setList(null);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  const openList = (t: "followers" | "following") => {
    window.history.pushState({ cactusList: t }, "");
    setList(t);
    window.scrollTo({ top: 0 });
  };
  const openClubs = () => {
    setTab("clubs");
    document.getElementById("profile-tabs")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  /** A row for a server account id: you, or their profile. */
  const rowOfId = (id: string): FollowRow[] => {
    if (id === social.me) return [{ handle: session?.handle ?? "you", name: session?.name ?? "You", you: true }];
    const p = social.profiles[id];
    return p ? [{ handle: p.handle, name: p.name, avatar: p.avatar }] : [];
  };
  const rowOfHandle = (h: string): FollowRow => {
    const p = findPerson(h) ?? profileByHandle(social, h);
    return { handle: h, name: p?.name ?? h, avatar: p && "avatar" in p ? p.avatar : null };
  };
  const selfId = real?.id ?? (me ? social.me : null);
  const followersList: FollowList = selfId
    ? { rows: social.follows.filter((f) => f.followee === selfId).flatMap((f) => rowOfId(f.follower)), total: 0 }
    : me
      ? { rows: [], total: 0 }
      : sampleList(person, "followers", following, session);
  const followingList: FollowList = me
    ? { rows: follows.map(rowOfHandle), total: 0 }
    : real
      ? { rows: social.follows.filter((f) => f.follower === real.id).flatMap((f) => rowOfId(f.followee)), total: 0 }
      : sampleList(person, "following", following, session);

  if (person.remote && !real)
    return (
      <div className="mx-auto max-w-2xl py-16 text-center text-sm text-muted">
        {missing || (!social.me && social.ready) ? "This person isn't on Cactus." : social.me || !social.ready ? "Loading…" : "Sign in to see people on Cactus."}
      </div>
    );

  if (list && !hidden)
    return (
      <FollowLists
        name={name}
        me={me}
        tab={list}
        onTab={setList}
        onBack={() => window.history.back()}
        followers={followersList}
        following={followingList}
        tickers={me ? tickers : undefined}
        follows={follows}
      />
    );

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-5 flex items-center justify-between">
        <Link href="/social" className="-ml-1 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-foreground">
          <ChevronLeft className="size-4" /> Social
        </Link>
        {real && !me && <MoreMenu kind="person" person={{ handle: real.handle, name: real.name }} className="-mr-2" />}
      </div>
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
        {(hidden || (me && session?.private)) && (
          <p className="mt-2 inline-flex items-center gap-1 text-xs text-muted">
            <Lock className="size-3" /> Private profile
          </p>
        )}
        <dl className="mt-4 flex justify-center gap-7 text-sm">
          {[
            ["Posts", mine.length],
            // Following them adds you to their sample count. A private profile's lists stay hidden.
            ...(hidden
              ? []
              : ([
                  ["Followers", counts ? counts.followers : person.followers + (!me && following ? 1 : 0)],
                  ["Following", me ? follows.length + (data.tickerFollows ?? []).length : counts ? counts.following : person.following],
                ] as const)),
            // Clubs are private: only your own count shows.
            ...(me ? [["Clubs", clubs.length] as const] : []),
          ].map(([label, n]) => {
            // Followers, Following and (your own) Clubs open their lists; Posts are right below.
            const open = label === "Followers" ? () => openList("followers") : label === "Following" ? () => openList("following") : label === "Clubs" ? openClubs : null;
            const body = (
              <>
                <span className="block text-lg font-semibold tabular-nums">{n}</span>
                <span className="text-muted">{label}</span>
              </>
            );
            return (
              <div key={label}>
                <dt className="sr-only">{label}</dt>
                <dd>
                  {open ? (
                    <button type="button" onClick={open} className="rounded-lg px-1 hover:opacity-70">
                      {body}
                    </button>
                  ) : (
                    <span className="block px-1">{body}</span>
                  )}
                </dd>
              </div>
            );
          })}
        </dl>
        <div className="mt-5 grid w-full max-w-md grid-cols-2 gap-2">
          {me ? (
            <Link href="/settings/profile" className="col-span-2 rounded-full border border-border py-2.5 text-sm font-semibold hover:bg-surface-raised">
              Edit profile
            </Link>
          ) : isBlocked ? (
            <button
              type="button"
              onClick={() => void setBlock(real!.id, false)}
              className="col-span-2 rounded-full border border-border py-2.5 text-sm font-semibold hover:bg-surface-raised"
            >
              Unblock
            </button>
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
      <div id="profile-tabs" role="tablist" className="mt-8 grid scroll-mt-4 grid-cols-2 border-b border-border text-sm font-semibold">
        {(["posts", "clubs"] as const).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={cn("-mb-px border-b-2 py-3", tab === t ? "border-foreground text-foreground" : "border-transparent text-muted hover:text-foreground")}
          >
            {t === "posts" ? "Posts" : "Clubs"}
          </button>
        ))}
      </div>
      ) : (
        <h2 className="mt-8 border-b border-border pb-3 text-center text-sm font-semibold">Posts</h2>
      )}

      <div className="mt-4">
        {tab === "clubs" ? (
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
                actions={<PostActions postId={p.id} href={`/social/post/${p.id}`} likes={p.likes} reposts={p.reposts} replies={p.replies} targets={me ? undefined : targets} canRepost={!me} canDelete={me} by={me ? undefined : { handle: p.handle, name: p.author }} />}
              />
            ))}
          </ul>
        ) : (
          <p className="rounded-card border border-dashed border-border px-5 py-8 text-center text-sm text-muted">
            {me ? "You haven't posted yet." : isBlocked ? "You blocked this person." : "No posts yet."}
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * Lists for a sample person. Their counts are made up, so only other sample
 * people show (and you, when you follow them), with "Showing x of y" below.
 */
function sampleList(person: Person, kind: "followers" | "following", youFollow: boolean, session: { name?: string; handle?: string } | null): FollowList {
  const seed = [...person.handle].reduce((n, c) => n + c.charCodeAt(0), 0) + (kind === "following" ? 3 : 0);
  const others = people.filter((p) => p.handle !== person.handle).filter((_, i) => (i + seed) % 3 !== 0);
  const rows: FollowRow[] = others.map((p) => ({ handle: p.handle, name: p.name }));
  if (kind === "followers" && youFollow) rows.unshift({ handle: session?.handle ?? "you", name: session?.name ?? "You", you: true });
  const total = kind === "followers" ? person.followers + (youFollow ? 1 : 0) : person.following;
  return { rows: rows.slice(0, total), total };
}
