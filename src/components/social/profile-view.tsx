"use client";

import Link from "next/link";
import { ChevronLeft, Users } from "lucide-react";
import { cn } from "@/lib/cn";
import { toggleFollow, useLocalData } from "@/lib/local-store";
import { defaultFollows, type Person } from "@/lib/people";
import type { FeedPost } from "@/lib/sample-feed";
import { useSession } from "@/lib/session";
import { useBooks } from "@/lib/books";
import { PostActions } from "@/components/activity/post-actions";
import { PostCard } from "./post-card";
import { Avatar } from "./social-feed";
import { MyAvatar } from "@/components/settings/account-settings";

type Target = { id: string; name: string; kind: "club" | "dm" };

/** Someone's profile: who they are, their clubs, Follow, and their posts. "you" is your own. */
export function ProfileView({ person, posts, targets }: { person: Person; posts: FeedPost[]; targets: Target[] }) {
  const data = useLocalData();
  const session = useSession();
  const books = useBooks();
  const me = person.handle === "you";
  const follows = data.follows ?? defaultFollows;
  const following = follows.includes(person.handle);
  const mine: FeedPost[] = me
    ? data.posts
        .filter((p) => !p.repostOf)
        .slice()
        .reverse()
        .map((p) => ({ id: p.id, author: "You", handle: "you", time: new Date(p.at).toLocaleDateString("en-US", { month: "short", day: "numeric" }), text: p.text, newsId: p.newsId, news: p.news, stock: p.stock, likes: 0, reposts: 0, comments: 0 }))
    : posts;
  const clubs = me ? books.clubs.map((c) => ({ slug: c.slug, name: c.name })) : person.clubs;
  const name = me ? (session?.name ?? "You") : person.name;

  return (
    <div className="max-w-2xl">
      <Link href="/social" className="-ml-1 mb-5 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-foreground">
        <ChevronLeft className="size-4" /> Social
      </Link>
      <div className="flex items-start gap-4">
        {me ? (
          <MyAvatar />
        ) : (
          <Avatar name={person.name} size="size-16 text-xl" />
        )}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-2xl font-semibold tracking-tight">{name}</h1>
          <p className="text-sm text-muted">@{person.handle}</p>
        </div>
        {me && (
          <Link href="/settings/profile" className="shrink-0 rounded-full border border-border px-4 py-2 text-sm font-semibold hover:bg-surface-raised">
            Edit profile
          </Link>
        )}
        {!me && (
          <Link href={`/messages/${person.handle}`} className="shrink-0 rounded-full border border-border px-4 py-2 text-sm font-semibold hover:bg-surface-raised">
            Message
          </Link>
        )}
        {!me && (
          <button
            type="button"
            onClick={() => toggleFollow(person.handle, follows)}
            aria-pressed={following}
            className={cn(
              "shrink-0 rounded-full px-5 py-2 text-sm font-semibold transition",
              following ? "border border-border hover:bg-surface-raised" : "bg-accent text-accent-foreground hover:brightness-110",
            )}
          >
            {following ? "Following" : "Follow"}
          </button>
        )}
      </div>
      {person.bio && !me && <p className="mt-4 text-[15px]">{person.bio}</p>}
      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
        <span>
          <span className="font-semibold text-foreground">{mine.length}</span> posts
        </span>
        {me && (
          <span>
            <span className="font-semibold text-foreground">{follows.length}</span> following
          </span>
        )}
      </div>
      {clubs.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {clubs.map((c) =>
            me ? (
              <Link key={c.slug} href={`/clubs/${c.slug}`} className="inline-flex items-center gap-1.5 rounded-full bg-surface-raised px-3 py-1 text-sm font-medium hover:bg-surface-hover">
                <Users className="size-3.5" /> {c.name}
              </Link>
            ) : (
              // Someone else's club: you can't open it unless you're a member.
              <span key={c.slug} className="inline-flex items-center gap-1.5 rounded-full bg-surface-raised px-3 py-1 text-sm font-medium">
                <Users className="size-3.5" /> {c.name}
              </span>
            ),
          )}
        </div>
      )}
      <h2 className="mt-8 mb-3 text-lg font-semibold tracking-tight">Posts</h2>
      {mine.length ? (
        <ul className="divide-y divide-border rounded-card border border-border bg-surface">
          {mine.map((p) => (
            <PostCard
              key={p.id}
              post={p}
              actions={<PostActions postId={p.id} likes={p.likes} reposts={p.reposts} replies={p.replies} targets={me ? undefined : targets} canRepost={!me} />}
            />
          ))}
        </ul>
      ) : (
        <p className="rounded-card border border-dashed border-border px-5 py-8 text-center text-sm text-muted">
          {me ? "You haven't posted yet." : "No posts yet."}
        </p>
      )}
    </div>
  );
}
