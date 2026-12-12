"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, Ticket, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { priceOf, useBooks } from "@/lib/books";
import { addClub, addInvite, rejoinClub, useLocalData, type MyClub } from "@/lib/local-store";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const field = "h-11 w-full rounded-xl border border-border bg-surface px-3.5 text-[15px] outline-none focus:border-accent";
const amounts = [1_000, 5_000, 10_000, 25_000];

function Back({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="-ml-1 mb-5 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-foreground">
      <ChevronLeft className="size-4" />
      {label}
    </Link>
  );
}

/** Start a club: name, starting paper cash, and friends to invite. */
export function NewClubForm() {
  const router = useRouter();
  const cash = useBooks().me.cash;
  const [name, setName] = useState("");
  const [pick, setStart] = useState(5_000);
  // The club's starting cash comes out of your buying power.
  const start = pick <= cash ? pick : ([...amounts].reverse().find((a) => a <= cash) ?? 0);
  const [friend, setFriend] = useState("");
  const [friends, setFriends] = useState<string[]>([]);
  const ok = name.trim().length >= 2 && start > 0;

  const addFriend = () => {
    const f = friend.trim();
    if (f && !friends.includes(f)) setFriends([...friends, f]);
    setFriend("");
  };

  return (
    <div className="max-w-lg">
      <Back href="/clubs" label="Clubs" />
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">New club</h1>
      <p className="mt-1.5 mb-8 text-sm text-muted">Pick a name and how much paper cash the club starts with. Club rules start at their defaults; change them by vote.</p>
      <form
        className="space-y-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (!ok) return;
          const slug = addClub({ name: name.trim(), members: ["You"], start, paidIn: start });
          friends.forEach((f) => addInvite(slug, f));
          router.push(`/clubs/${slug}`);
        }}
      >
        <label className="block text-sm font-medium">
          Club name
          <input className={cn(field, "mt-1.5")} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Friday Night Fund" maxLength={40} />
        </label>
        <div>
          <p className="text-sm font-medium">Starting cash</p>
          <div className="mt-1.5 grid grid-cols-4 gap-2">
            {amounts.map((a) => (
              <button
                key={a}
                type="button"
                disabled={a > cash}
                aria-pressed={start === a}
                onClick={() => setStart(a)}
                className={cn(
                  "tabular rounded-xl border py-2.5 text-sm font-semibold transition-colors disabled:opacity-35",
                  start === a ? "border-accent bg-accent text-accent-foreground" : "border-border hover:bg-surface-raised",
                )}
              >
                {usd.format(a).replace(",000", "k")}
              </button>
            ))}
          </div>
          {cash >= amounts[0] ? (
            <p className="mt-1.5 text-xs text-muted">Comes out of your buying power ({usd.format(cash)}). It&apos;s yours again if you leave.</p>
          ) : (
            <p className="mt-1.5 text-xs text-loss">
              You need at least {usd.format(amounts[0])} of buying power.{" "}
              <Link href="/individual" className="font-semibold underline">
                Redeem your code on Home
              </Link>
            </p>
          )}
        </div>
        <div>
          <label className="text-sm font-medium" htmlFor="friend">
            Invite friends <span className="font-normal text-muted">(optional)</span>
          </label>
          <div className="mt-1.5 flex gap-2">
            <input
              id="friend"
              className={field}
              value={friend}
              onChange={(e) => setFriend(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addFriend();
                }
              }}
              placeholder="Friend's name"
            />
            <button type="button" onClick={addFriend} disabled={!friend.trim()} className="rounded-xl border border-border px-4 text-sm font-semibold hover:bg-surface-raised disabled:opacity-50">
              Add
            </button>
          </div>
          {friends.length > 0 && (
            <ul className="mt-2 flex flex-wrap gap-2">
              {friends.map((f) => (
                <li key={f} className="inline-flex items-center gap-1 rounded-full bg-surface-raised py-1 pr-1.5 pl-3 text-sm">
                  {f}
                  <button type="button" aria-label={`Remove ${f}`} onClick={() => setFriends(friends.filter((x) => x !== f))} className="rounded-full p-0.5 text-muted hover:text-foreground">
                    <X className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-1.5 text-xs text-muted">You&apos;ll also get a code to share once the club is made.</p>
        </div>
        <button type="submit" disabled={!ok} className="w-full rounded-full bg-accent py-3 text-sm font-semibold text-accent-foreground transition disabled:opacity-40">
          Create club
        </button>
      </form>
    </div>
  );
}

/** Sample invites waiting for you, so joining can be tried before accounts exist. */
const sampleInvites: (Omit<MyClub, "at"> & { from: string; blurb: string })[] = [
  {
    slug: "riverside-value",
    code: "RIVER8",
    name: "Riverside Value Club",
    from: "Nina",
    blurb: "Dividend stocks, long holds",
    members: ["Nina", "Caleb", "Rosa", "You"],
    start: 12_000,
    trades: [
      { symbol: "JNJ", shares: 10, price: 248.6, at: Date.UTC(2026, 10, 3, 15) },
      { symbol: "KO", shares: 25, price: 92.4, at: Date.UTC(2026, 10, 10, 15) },
    ],
    joinedFrom: "Nina",
  },
  {
    slug: "chip-squad",
    code: "CHIPS5",
    name: "Chip Squad",
    from: "Leo",
    blurb: "Semiconductors only",
    members: ["Leo", "Ari", "You"],
    start: 6_000,
    trades: [{ symbol: "AMD", shares: 6, price: 389.2, at: Date.UTC(2026, 10, 18, 15) }],
    joinedFrom: "Leo",
  },
];

/** Join with a code, accept a waiting invite, or rejoin a club you left. */
export function JoinClub() {
  const router = useRouter();
  const data = useLocalData();
  const { left, me } = useBooks();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const pending = sampleInvites.filter((i) => !data.myClubs.some((m) => m.slug === i.slug));

  // Joining buys an even share of what the club is worth today (cash plus
  // holdings at current prices), from your buying power. So joining is never a gain.
  const buyIn = (inv: (typeof sampleInvites)[number]) => {
    const value = (inv.trades ?? []).reduce((v, t) => v + t.shares * (priceOf(t.symbol) - t.price), inv.start);
    return Math.round((value / inv.members.length) * 100) / 100;
  };
  const join = (inv: (typeof sampleInvites)[number]) => {
    if (buyIn(inv) > me.cash) return setError(`Joining ${inv.name} takes ${usd.format(buyIn(inv))} of buying power. You have ${usd.format(Math.max(0, me.cash))}.`);
    const { from, blurb, ...club } = inv;
    void from;
    void blurb;
    router.push(`/clubs/${addClub({ ...club, paidIn: buyIn(inv), share: 1 / inv.members.length })}`);
  };

  return (
    <div className="max-w-lg">
      <Back href="/clubs" label="Clubs" />
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Join a club</h1>
      <p className="mt-1.5 mb-8 text-sm text-muted">Enter the code a friend shared with you.</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const c = code.trim().toUpperCase();
          const inv = sampleInvites.find((i) => i.code === c);
          const back = left.find((b) => b.code === c);
          if (inv) join(inv);
          else if (back) {
            rejoinClub(back.slug);
            router.push(`/clubs/${back.slug}`);
          } else setError("No club found with that code. Codes are 6 letters or numbers.");
        }}
        className="flex gap-2"
      >
        <input
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            setError("");
          }}
          placeholder="Invite code"
          maxLength={8}
          autoCapitalize="characters"
          className={cn(field, "font-mono tracking-[0.2em] uppercase")}
        />
        <button type="submit" disabled={!code.trim()} className="rounded-xl bg-accent px-5 text-sm font-semibold text-accent-foreground disabled:opacity-40">
          Join
        </button>
      </form>
      {error && <p className="mt-2 text-sm text-loss">{error}</p>}

      {pending.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 text-lg font-semibold tracking-tight">Invites</h2>
          <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
            {pending.map((i) => (
              <li key={i.slug} className="flex items-center gap-3 px-5 py-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-raised">
                  <Ticket className="size-4 text-muted" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{i.name}</p>
                  <p className="truncate text-xs text-muted">
                    {i.from} invited you · {i.members.length - 1} members · buy-in {usd.format(buyIn(i))}
                  </p>
                </div>
                <button type="button" onClick={() => join(i)} className="rounded-full bg-accent px-4 py-1.5 text-sm font-semibold text-accent-foreground">
                  Join
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-subtle">Sample invites, so you can try joining.</p>
        </section>
      )}

      {left.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 text-lg font-semibold tracking-tight">Clubs you left</h2>
          <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
            {left.map((b) => (
              <li key={b.slug} className="flex items-center gap-3 px-5 py-4">
                <p className="min-w-0 flex-1 truncate text-sm font-semibold">{b.name}</p>
                <button
                  type="button"
                  onClick={() => {
                    rejoinClub(b.slug);
                    router.push(`/clubs/${b.slug}`);
                  }}
                  className="rounded-full border border-border px-4 py-1.5 text-sm font-semibold hover:bg-surface-raised"
                >
                  Rejoin
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
