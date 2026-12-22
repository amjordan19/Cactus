"use client";

import { useEffect, useState } from "react";
import { searchPeople } from "@/lib/chat-server";
import { server, useLiveAccount, useSocial } from "@/lib/social-server";
import Link from "next/link";
import { ChevronLeft, Search } from "lucide-react";
import { useLocalData } from "@/lib/local-store";
import { defaultFollows } from "@/lib/people";
import { Avatar } from "@/components/social/social-feed";

type P = { handle: string; name: string; bio: string; photo?: string | null };

/** Search people and open a chat with one. People you follow come first. */
export function NewMessage({ people }: { people: P[] }) {
  const follows = useLocalData().follows ?? defaultFollows;
  const social = useSocial();
  const live = useLiveAccount();
  // Signed in: real people you follow instead of the sample people.
  const suggested: P[] = live
    ? social.follows
        .filter((f) => f.follower === social.me)
        .flatMap((f) => (social.profiles[f.followee] ? [social.profiles[f.followee]] : []))
        .map((p) => ({ handle: p.handle, name: p.name, bio: `@${p.handle} on Cactus`, photo: p.avatar }))
    : people;
  const [q, setQ] = useState("");
  const [found, setFound] = useState<P[]>([]);
  const query = q.trim().toLowerCase().replace(/^@/, "");
  // Real people on Cactus, as you type.
  useEffect(() => {
    if (!query || !server.live()) return;
    const t = setTimeout(() => void searchPeople(query).then((r) => setFound(r.map((p) => ({ handle: p.handle, name: p.name, bio: `@${p.handle} on Cactus`, photo: p.avatar })))), 200);
    return () => clearTimeout(t);
  }, [query]);
  const list = [...(query ? found : []), ...suggested.filter((p) => !found.some((f) => f.handle === p.handle))]
    .filter((p) => !query || p.name.toLowerCase().includes(query) || p.handle.includes(query))
    .sort((a, b) => Number(follows.includes(b.handle)) - Number(follows.includes(a.handle)) || a.name.localeCompare(b.name));
  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/messages" className="-ml-1 mb-5 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-foreground">
        <ChevronLeft className="size-4" /> Messages
      </Link>
      <h1 className="mb-4 text-2xl font-semibold tracking-tight">New message</h1>
      <label className="flex items-center gap-2 rounded-full bg-surface-raised px-4 py-3 focus-within:ring-2 focus-within:ring-border-strong">
        <Search className="size-4 shrink-0 text-subtle" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search people"
          aria-label="Search people"
          autoFocus
          className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-subtle"
        />
      </label>
      {list.length ? (
        <ul className="mt-4 divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
          {list.map((p) => (
            <li key={p.handle}>
              <Link href={`/messages/${p.handle}`} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-raised/60">
                <Avatar name={p.name} photo={p.photo} size="size-11" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">
                    {p.name} <span className="font-normal text-muted">@{p.handle}</span>
                  </p>
                  <p className="truncate text-sm text-muted">{follows.includes(p.handle) ? "You follow them" : p.bio}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-8 text-center text-sm text-muted">
          {query ? <>No one matches &ldquo;{q}&rdquo;.</> : "Search for someone by name or @handle."}
        </p>
      )}
    </div>
  );
}
