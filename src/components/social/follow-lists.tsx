"use client";

import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { cn } from "@/lib/cn";
import { toggleFollow } from "@/lib/local-store";
import { FollowTicker } from "./follow-ticker";
import { Avatar } from "./social-feed";
import { MyAvatar } from "@/components/settings/account-settings";

/** One person in a Followers or Following list. `you` is the signed-in person. */
export type FollowRow = { handle: string; name: string; avatar?: string | null; you?: boolean };

export type FollowList = { rows: FollowRow[]; total: number };

/**
 * Who follows someone and who they follow, opened by tapping the counts on a
 * profile. Each row opens that person's profile and has its own Follow button.
 * On your own profile, Following also lists the tickers you follow.
 */
export function FollowLists({
  name,
  tab,
  onTab,
  onBack,
  followers,
  following,
  tickers,
  follows,
  me,
}: {
  name: string;
  tab: "followers" | "following";
  onTab: (t: "followers" | "following") => void;
  onBack: () => void;
  followers: FollowList;
  following: FollowList;
  /** Tickers you follow: only on your own profile. */
  tickers?: string[];
  /** Who you follow now, for the Follow buttons. */
  follows: string[];
  me: boolean;
}) {
  const list = tab === "followers" ? followers : following;
  const showTickers = tab === "following" && tickers !== undefined;
  const people = (
    <PeopleRows
      rows={list.rows}
      follows={follows}
      empty={
        tab === "followers"
          ? me
            ? "No followers yet."
            : "No followers yet."
          : me
            ? "No one yet. Follow people from their profiles."
            : "Not following anyone yet."
      }
    />
  );

  return (
    <div className="mx-auto max-w-2xl">
      <button type="button" onClick={onBack} className="-ml-1 mb-5 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-foreground">
        <ChevronLeft className="size-4" /> {me ? "Your profile" : name}
      </button>
      <div role="tablist" className="grid grid-cols-2 border-b border-border text-sm font-semibold">
        {(["followers", "following"] as const).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => onTab(t)}
            className={cn("-mb-px border-b-2 py-3", tab === t ? "border-foreground text-foreground" : "border-transparent text-muted hover:text-foreground")}
          >
            {t === "followers" ? "Followers" : "Following"}
          </button>
        ))}
      </div>

      <div className="mt-4">
        {showTickers ? (
          <div className="space-y-6">
            <section>
              <h3 className="mb-2 text-sm font-semibold text-muted">People</h3>
              {people}
            </section>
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
          </div>
        ) : (
          people
        )}
        {list.total > list.rows.length && (
          // Sample profiles have made-up counts: only the sample people are listed.
          <p className="mt-3 text-center text-xs text-muted">
            Showing {list.rows.length} of {list.total}.
          </p>
        )}
      </div>
    </div>
  );
}

function PeopleRows({ rows, follows, empty }: { rows: FollowRow[]; follows: string[]; empty: string }) {
  if (!rows.length) return <p className="rounded-card border border-dashed border-border px-5 py-6 text-center text-sm text-muted">{empty}</p>;
  return (
    <ul className="divide-y divide-border rounded-card border border-border bg-surface">
      {rows.map((r) => {
        const on = follows.includes(r.handle);
        return (
          <li key={r.handle} className="flex items-center gap-3 px-5 py-3">
            <Link href={`/people/${r.you ? "you" : r.handle}`} className="flex min-w-0 flex-1 items-center gap-3 hover:opacity-80">
              {r.you ? (
                <MyAvatar size="size-10" />
              ) : r.avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={r.avatar} alt="" className="size-10 shrink-0 rounded-full object-cover" />
              ) : (
                <Avatar name={r.name} />
              )}
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{r.name}</span>
                <span className="block truncate text-xs text-muted">@{r.handle}</span>
              </span>
            </Link>
            {!r.you && (
              <button
                type="button"
                onClick={() => toggleFollow(r.handle, follows)}
                aria-pressed={on}
                className={cn(
                  "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
                  on ? "border border-border hover:bg-surface-raised" : "bg-accent text-accent-foreground hover:brightness-110",
                )}
              >
                {on ? "Following" : "Follow"}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
