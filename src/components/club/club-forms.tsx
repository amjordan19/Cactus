"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, Ticket, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { inviteValue, joinRule, minStakeToVote, useBooks } from "@/lib/books";
import { addClub, addInvite, cancelJoin, rejoinClub, requestJoin } from "@/lib/local-store";
import { Sheet } from "@/components/club/club-view";
import { othersIn, sampleInvites, type SampleInvite } from "@/lib/sample-invites";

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


/** Join with a code or a waiting invite: choose how much to put in, then members approve. */
export function JoinClub() {
  const { left, requests, clubs } = useBooks();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [open, setOpen] = useState<SampleInvite | null>(null);
  const router = useRouter();
  const busy = (slug: string) => clubs.some((c) => c.slug === slug) || requests.some((r) => r.slug === slug && r.state === "pending");
  const pending = sampleInvites.filter((i) => !busy(i.slug));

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
          if (inv && clubs.some((x) => x.slug === inv.slug)) setError(`You're already in ${inv.name}.`);
          else if (inv && busy(inv.slug)) setError(`Your request to join ${inv.name} is waiting for approval.`);
          else if (inv) setOpen(inv);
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
          aria-label="Invite code"
          maxLength={8}
          autoCapitalize="characters"
          className={cn(field, "font-mono tracking-[0.2em] uppercase")}
        />
        <button type="submit" disabled={!code.trim()} className="rounded-xl bg-accent px-5 text-sm font-semibold text-accent-foreground disabled:opacity-40">
          Join
        </button>
      </form>
      {error && <p className="mt-2 text-sm text-loss">{error}</p>}

      <JoinRequests />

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
                    {i.from} invited you · {othersIn(i).length} members · {i.blurb}
                  </p>
                </div>
                <button type="button" onClick={() => setOpen(i)} className="rounded-full bg-accent px-4 py-1.5 text-sm font-semibold text-accent-foreground">
                  Join
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-subtle">Sample invites, so you can try joining.</p>
        </section>
      )}
      {open && <JoinSheet inv={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

const pct = (x: number) => `${(x * 100).toFixed(x < 0.1 ? 1 : 0)}%`;

/** Choose how much to put in, see the stake it buys, then send the request. */
function JoinSheet({ inv, onClose }: { inv: SampleInvite; onClose: () => void }) {
  const router = useRouter();
  const cash = useBooks().me.cash;
  const [text, setText] = useState("");
  const amount = Math.round(Number(text.replace(/[^0-9.]/g, "")) * 100) / 100 || 0;
  const value = inviteValue(inv);
  const existing = othersIn(inv).length;
  const rule = joinRule(inv.slug, existing);
  const stake = amount > 0 ? amount / (value + amount) : 0;
  const min = minStakeToVote(inv.slug, existing + 1);
  const minAmount = Math.ceil((min * value) / (1 - min));
  const tooMuch = amount > cash + 1e-6;
  const ok = amount > 0 && !tooMuch;
  const money = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
  return (
    <Sheet title={`Join ${inv.name}`} onClose={onClose}>
      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-xl bg-surface-raised px-3 py-2">
          <dt className="text-xs text-muted">Club is worth</dt>
          <dd className="tabular font-semibold">{money(value)}</dd>
        </div>
        <div className="rounded-xl bg-surface-raised px-3 py-2">
          <dt className="text-xs text-muted">Members</dt>
          <dd className="truncate font-semibold">{othersIn(inv).join(", ")}</dd>
        </div>
      </dl>
      <label className="mt-4 block text-sm font-medium" htmlFor="join-amount">
        How much are you putting in?
      </label>
      <div className={cn("mt-1.5 flex items-center rounded-xl border bg-surface px-3.5 focus-within:border-accent", tooMuch ? "border-loss" : "border-border")}>
        <span className="text-lg text-muted">$</span>
        <input
          id="join-amount"
          inputMode="decimal"
          autoFocus
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="0"
          className="tabular h-12 min-w-0 flex-1 bg-transparent px-1 text-lg font-semibold outline-none"
        />
        <button type="button" onClick={() => setText(String(Math.max(0, Math.floor(cash))))} className="text-sm font-semibold text-muted hover:text-foreground">
          Max
        </button>
      </div>
      <p className="mt-1.5 text-xs text-muted">From your buying power ({money(Math.max(0, cash))}). It goes into the club&apos;s cash.</p>
      {tooMuch && <p className="mt-1 text-sm text-loss">That&apos;s more than your buying power.</p>}

      <div className="mt-4 rounded-xl border border-border px-4 py-3">
        <p className="text-sm">
          Your stake: <span className="tabular text-lg font-semibold">{pct(stake)}</span>
          <span className="text-muted"> of the club</span>
        </p>
        <p className={cn("mt-1 text-xs", amount > 0 && stake < min ? "text-loss" : "text-muted")}>
          Voting needs {pct(min)} (club rule: ownership needed to vote). Put in at least {money(minAmount)} to vote.
        </p>
      </div>

      <p className="mt-4 text-xs text-muted">
        {rule.open
          ? "This club lets anyone join right away."
          : `Members vote on new members: ${rule.needed} of ${existing} must say yes. Your money is held until they decide, and comes back if they say no.`}
      </p>
      <button
        type="button"
        disabled={!ok}
        onClick={() => {
          requestJoin(inv.slug, amount);
          onClose();
          if (rule.open) router.push("/clubs");
        }}
        className="mt-4 w-full rounded-full bg-accent py-3 text-sm font-semibold text-accent-foreground transition disabled:opacity-40"
      >
        {rule.open ? `Join with ${money(amount)}` : `Send request with ${money(amount)}`}
      </button>
    </Sheet>
  );
}

/** Your join requests: waiting (with live votes), or turned down. */
export function JoinRequests({ className = "mt-8" }: { className?: string }) {
  const { requests } = useBooks();
  const shown = requests.filter((r) => r.state !== "approved");
  if (!shown.length) return null;
  const money = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
  return (
    <section className={className}>
      <h2 className="mb-3 text-lg font-semibold tracking-tight">Your requests</h2>
      <ul className="space-y-2">
        {shown.map((r) => (
          <li key={r.id} className="rounded-card border border-border bg-surface px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{r.name}</p>
                <p className={cn("text-xs", r.state === "declined" ? "text-loss" : "text-muted")}>
                  {r.state === "declined"
                    ? `Not approved · your ${money(r.amount)} is back in your buying power`
                    : `Waiting for approval · ${r.yes} of ${r.needed} yes · ${money(r.amount)} held`}
                </p>
              </div>
              <button type="button" onClick={() => cancelJoin(r.id)} className="shrink-0 rounded-full border border-border px-3 py-1.5 text-xs font-semibold hover:bg-surface-raised">
                {r.state === "declined" ? "Dismiss" : "Cancel"}
              </button>
            </div>
            {r.state === "pending" && (
              <div className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-surface-raised">
                <span className="bg-gain transition-all" style={{ width: `${(r.yes / Math.max(1, r.existing)) * 100}%` }} />
                <span className="bg-loss transition-all" style={{ width: `${(r.no / Math.max(1, r.existing)) * 100}%` }} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
