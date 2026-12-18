"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronLeft, Globe, Ticket, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { inviteValue, joinRule, minStakeToVote, priceOf, useBooks } from "@/lib/books";
import { StockLogo } from "@/components/stocks/stock-logo";
import { addClub, addInvite, cancelJoin, rejoinClub, requestJoin } from "@/lib/local-store";
import { Sheet } from "@/components/club/club-view";
import { othersIn, sampleInvites, type SampleInvite } from "@/lib/sample-invites";
import { SettingsForm } from "@/components/settings/settings-form";
import { ClubRulesList } from "@/components/club/club-rules-list";
import { clubSettingsSections, type SettingsSection } from "@/lib/settings-sections";
import { clubSettingsKey, readSaved, writeSaved } from "@/lib/settings-store";
import { money } from "@/lib/club-server";

const usd = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
const field = "h-11 w-full rounded-xl border border-border bg-surface px-3.5 text-[15px] outline-none focus:border-accent";
/** Rule choices made while starting a club; moved to the club's own key when it's created. */
const DRAFT_KEY = "cactus.club.new-draft.v1";

function Back({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="-ml-1 mb-5 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-foreground">
      <ChevronLeft className="size-4" />
      {label}
    </Link>
  );
}

/** How many of a section's rules differ from their defaults. */
function changedIn(section: SettingsSection, values: Record<string, string>) {
  return (section.cards ?? [])
    .flatMap((c) => c.settings)
    .filter((st) => values[st.id] !== undefined && values[st.id] !== st.default).length;
}

/** Start a club: name, how much cash you put in, its rules, and friends to invite. */
export function NewClubForm() {
  const router = useRouter();
  const cash = useBooks().me.cash;
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [rules, setRules] = useState<Record<string, string>>({});
  // Every visit starts from the default rules (rule forms only mount once a section is opened).
  useEffect(() => writeSaved({}, DRAFT_KEY), []);
  const [open, setOpen] = useState<string | null>(null);
  const [friend, setFriend] = useState("");
  const [friends, setFriends] = useState<string[]>([]);
  // The club's starting cash comes out of your buying power: any amount up to all of it.
  const start = Math.round(Number(text.replace(/[^0-9.]/g, "")) * 100) / 100 || 0;
  const tooMuch = start > cash + 1e-6;
  const ok = name.trim().length >= 2 && start > 0 && !tooMuch;
  const changed = clubSettingsSections.reduce((n, sec) => n + changedIn(sec, rules), 0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const addFriend = () => {
    const f = friend.trim();
    if (f && !friends.includes(f)) setFriends([...friends, f]);
    setFriend("");
  };

  return (
    <div className="max-w-lg">
      <Back href="/clubs" label="Clubs" />
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">New club</h1>
      <p className="mt-1.5 mb-8 text-sm text-muted">Name it, put in some cash and set the rules. Once it&apos;s made, rules only change by vote.</p>
      <form
        className="space-y-7"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!ok || busy) return;
          if (money.live()) {
            // The server takes the cash from your buying power and makes the club, its code and its chat.
            setBusy(true);
            setError("");
            const r = await money.createClub(name.trim(), start, readSaved(DRAFT_KEY));
            setBusy(false);
            if (r.error || !r.data) return setError(r.error ?? "Couldn't create the club. Try again.");
            writeSaved({}, DRAFT_KEY);
            friends.forEach((f) => addInvite(r.data!.slug, f));
            router.push(`/clubs/${r.data.slug}`);
            return;
          }
          const slug = addClub({ name: name.trim(), members: ["You"], start, paidIn: start });
          writeSaved(readSaved(DRAFT_KEY), clubSettingsKey(slug));
          writeSaved({}, DRAFT_KEY);
          friends.forEach((f) => addInvite(slug, f));
          router.push(`/clubs/${slug}`);
        }}
      >
        <label className="block text-sm font-medium">
          Club name
          <input className={cn(field, "mt-1.5")} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Friday Night Fund" maxLength={40} />
        </label>

        <div>
          <label className="text-sm font-medium" htmlFor="start-amount">
            How much are you putting in?
          </label>
          <div className={cn("mt-1.5 flex items-center rounded-xl border bg-surface px-3.5", tooMuch ? "border-loss" : "border-border focus-within:border-accent")}>
            <span className="text-lg text-muted">$</span>
            <input
              id="start-amount"
              inputMode="decimal"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="0"
              className="tabular h-12 min-w-0 flex-1 bg-transparent px-1 text-lg font-semibold outline-none"
            />
            <button
              type="button"
              disabled={cash < 1}
              onClick={() => setText(String(Math.max(0, Math.floor(cash))))}
              className="text-sm font-semibold text-muted hover:text-foreground disabled:opacity-40"
            >
              Max
            </button>
          </div>
          <p className="mt-1.5 text-xs text-muted">
            Buying power: <span className="tabular font-semibold text-foreground">{usd(Math.max(0, cash))}</span>. This becomes the club&apos;s starting cash, and your share comes back if you leave.
          </p>
          {tooMuch && <p className="mt-1 text-sm text-loss">That&apos;s more than your buying power.</p>}
          {cash < 0.01 && (
            <p className="mt-1 text-sm text-loss">
              You have no buying power yet.{" "}
              <Link href="/individual" className="font-semibold underline">
                Redeem your code on Home
              </Link>
            </p>
          )}
        </div>

        <div>
          <p className="text-sm font-medium">Club rules</p>
          <p className="mt-0.5 text-xs text-muted">
            {changed === 0 ? "All at their defaults. " : `${changed} changed from the defaults. `}
            Set them now; after the club is made, a change needs a vote.
          </p>
          <div className="mt-2 divide-y divide-border rounded-card border border-border bg-surface">
            {clubSettingsSections.map((sec) => {
              const n = changedIn(sec, rules);
              const isOpen = open === sec.slug;
              return (
                <div key={sec.slug}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpen(isOpen ? null : sec.slug)}
                    className="flex w-full items-center gap-3 px-4 py-3.5 text-left"
                  >
                    <sec.icon className="size-5 shrink-0 text-subtle" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">{sec.title}</span>
                      <span className="block text-xs text-muted">{sec.description}</span>
                    </span>
                    <span className={cn("text-xs font-medium", n ? "text-accent" : "text-subtle")}>{n ? `${n} changed` : "Defaults"}</span>
                    <ChevronDown className={cn("size-4 shrink-0 text-subtle transition-transform", isOpen && "rotate-180")} />
                  </button>
                  {isOpen && sec.cards && (
                    <div className="border-t border-border bg-surface-raised/40 p-3 sm:p-4">
                      <SettingsForm cards={sec.cards} storageKey={DRAFT_KEY} onChange={setRules} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <ClubRulesList compact />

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
        {error && <p className="text-sm text-loss">{error}</p>}
        <button type="submit" disabled={!ok || busy} className="w-full rounded-full bg-accent py-3 text-sm font-semibold text-accent-foreground transition disabled:opacity-40">
          {busy ? "Creating…" : start > 0 && !tooMuch ? `Create club with ${usd(start)}` : "Create club"}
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
  // Read after hydration so the server's HTML (no account) matches the first render.
  const live = useSyncExternalStore(
    () => () => {},
    () => money.live(),
    () => false,
  );
  const busy = (slug: string) => clubs.some((c) => c.slug === slug) || requests.some((r) => r.slug === slug && r.state === "pending");
  // Sample invites are for the preview only: real accounts join real clubs by code.
  const pending = live ? [] : sampleInvites.filter((i) => !busy(i.slug));

  // Finds a club by code: on the server for real accounts, else the samples.
  async function lookUp(raw: string) {
    const c = raw.trim().toUpperCase();
    if (money.live()) {
      // Real clubs: look the code up on the server.
      const club = await money.preview(c);
      if (!club) return setError("No club found with that code. Codes are 6 letters or numbers.");
      if (club.member) return setError(`You're already in ${club.name}.`);
      if (club.pending) return setError(`Your request to join ${club.name} is waiting for approval.`);
      // Its rules (privacy, stake to vote) for the join sheet.
      writeSaved(club.settings ?? {}, clubSettingsKey(club.slug));
      return setOpen({
        slug: club.slug,
        code: c,
        name: club.name,
        from: "",
        blurb: "",
        members: [...club.members, "You"],
        start: club.cash_cents / 100,
        trades: club.holdings.map((h) => ({ symbol: h.symbol, shares: Number(h.shares), price: 0, at: 0 })),
        server: { id: "", stakes: {}, cash: club.cash_cents / 100 },
      });
    }
    const inv = sampleInvites.find((i) => i.code === c);
    const back = left.find((b) => b.code === c);
    if (inv && clubs.some((x) => x.slug === inv.slug)) setError(`You're already in ${inv.name}.`);
    else if (inv && busy(inv.slug)) setError(`Your request to join ${inv.name} is waiting for approval.`);
    else if (inv) setOpen(inv);
    else if (back) {
      rejoinClub(back.slug);
      router.push(`/clubs/${back.slug}`);
    } else setError("No club found with that code. Codes are 6 letters or numbers.");
  }

  return (
    <div className="max-w-lg">
      <Back href="/clubs" label="Clubs" />
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Join a club</h1>
      <p className="mt-1.5 mb-8 text-sm text-muted">Enter the code a friend shared with you{live ? ", or pick a public club below" : ""}.</p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await lookUp(code);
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

      {live && <PublicClubs onPick={(c) => void lookUp(c)} />}

      {pending.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 text-lg font-semibold tracking-tight">Invites</h2>
          <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
            {pending.map((i) => (
              <li key={i.slug} className="flex items-center gap-3 px-5 py-4">
                <span className="icon-chip size-10 rounded-xl">
                  <Ticket className="size-[18px]" strokeWidth={1.75} />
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

/** Clubs set to Public, so anyone can find them. Private clubs only join by code. */
function PublicClubs({ onPick }: { onPick: (code: string) => void }) {
  const [list, setList] = useState<Awaited<ReturnType<typeof money.findClubs>> | undefined>(undefined);
  useEffect(() => {
    let on = true;
    void money.findClubs().then((l) => on && setList(l));
    return () => {
      on = false;
    };
  }, []);
  const shown = (list ?? []).filter((c) => !c.member);
  return (
    <section className="mt-10">
      <h2 className="text-lg font-semibold tracking-tight">Public clubs</h2>
      <p className="mt-0.5 mb-3 text-sm text-muted">Clubs that set their privacy to Public.</p>
      {list === undefined ? (
        <div className="h-24 animate-pulse rounded-card bg-surface-raised" />
      ) : shown.length ? (
        <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
          {shown.map((c) => (
            <li key={c.slug} className="flex items-center gap-3 px-5 py-4">
              <span className="icon-chip size-10 rounded-xl">
                <Globe className="size-[18px]" strokeWidth={1.75} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{c.name}</p>
                <p className="truncate text-xs text-muted">
                  {c.members} {c.members === 1 ? "member" : "members"} · {c.open ? "Anyone can join" : "Request to join"}
                </p>
              </div>
              <button type="button" onClick={() => onPick(c.code)} className="rounded-full bg-accent px-4 py-1.5 text-sm font-semibold text-accent-foreground">
                View
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-card border border-dashed border-border px-5 py-6 text-center text-sm text-muted">
          {list === null ? "Couldn't load public clubs." : "No public clubs to join yet."}
        </p>
      )}
    </section>
  );
}

const pct = (x: number) => `${(x * 100).toFixed(x < 0.1 ? 1 : 0)}%`;

/**
 * What the club holds, before you join: each stock and the cash, with its part
 * of the club. Once you type an amount, each row shows what your money buys
 * (it goes in the same mix the club holds now).
 */
function ClubPortfolio({ inv, value, amount }: { inv: SampleInvite; value: number; amount: number }) {
  const held = new Map<string, number>();
  for (const t of inv.trades ?? []) held.set(t.symbol, (held.get(t.symbol) ?? 0) + t.shares);
  const rows = [...held].filter(([, n]) => n > 1e-6).map(([symbol, shares]) => ({ symbol, shares, worth: shares * priceOf(symbol) }));
  rows.sort((a, b) => b.worth - a.worth);
  const cash = Math.max(0, value - rows.reduce((v, r) => v + r.worth, 0));
  const part = (x: number) => (value > 0 ? x / value : 0);
  const adds = amount > 0 && value > 0;
  return (
    <section className="mt-4">
      <h3 className="text-sm font-medium">What the club holds</h3>
      <ul className="mt-1.5 divide-y divide-border rounded-xl border border-border text-sm">
        {rows.map((r) => (
          <li key={r.symbol} className="flex items-center gap-3 px-3.5 py-2.5">
            <StockLogo symbol={r.symbol} className="size-8 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{r.symbol}</p>
              <p className="tabular text-xs text-muted">
                {+r.shares.toFixed(4)} shares · {pct(part(r.worth))}
              </p>
            </div>
            <div className="text-right">
              <p className="tabular">{usd(r.worth)}</p>
              {adds && <p className="tabular text-xs text-gain">+{+((r.shares * amount) / value).toFixed(4)} shares</p>}
            </div>
          </li>
        ))}
        <li className="flex items-center gap-3 px-3.5 py-2.5">
          <div className="min-w-0 flex-1">
            <p className="font-semibold">Cash</p>
            <p className="tabular text-xs text-muted">{pct(part(cash))}</p>
          </div>
          <div className="text-right">
            <p className="tabular">{usd(cash)}</p>
            {adds && <p className="tabular text-xs text-gain">+{usd(amount * part(cash))}</p>}
          </div>
        </li>
      </ul>
      {!rows.length && <p className="mt-1.5 text-xs text-muted">No stocks yet. Your money stays as club cash until members vote to buy.</p>}
    </section>
  );
}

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
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const ok = amount > 0 && !tooMuch && !busy;
  return (
    <Sheet title={`Join ${inv.name}`} onClose={onClose}>
      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-xl bg-surface-raised px-3 py-2">
          <dt className="text-xs text-muted">Club is worth</dt>
          <dd className="tabular font-semibold">{usd(value)}</dd>
        </div>
        <div className="rounded-xl bg-surface-raised px-3 py-2">
          <dt className="text-xs text-muted">Members</dt>
          <dd className="truncate font-semibold">{othersIn(inv).join(", ")}</dd>
        </div>
      </dl>
      <ClubPortfolio inv={inv} value={value} amount={amount} />
      <label className="mt-4 block text-sm font-medium" htmlFor="join-amount">
        How much are you putting in?
      </label>
      <div className={cn("mt-1.5 flex items-center rounded-xl border bg-surface px-3.5", tooMuch ? "border-loss" : "border-border focus-within:border-accent")}>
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
      <p className="mt-1.5 text-xs text-muted">From your buying power ({usd(Math.max(0, cash))}). It buys into the club&apos;s stocks in the same mix the club holds now.</p>
      {tooMuch && <p className="mt-1 text-sm text-loss">That&apos;s more than your buying power.</p>}

      <div className="mt-4 rounded-xl border border-border px-4 py-3">
        <p className="text-sm">
          Your stake: <span className="tabular text-lg font-semibold">{pct(stake)}</span>
          <span className="text-muted"> of the club</span>
        </p>
        <p className={cn("mt-1 text-xs", amount > 0 && stake < min ? "text-loss" : "text-muted")}>
          Voting needs {pct(min)} (club rule: stake to vote). Put in at least {usd(minAmount)} to vote.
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
        onClick={async () => {
          if (inv.server) {
            setBusy(true);
            const r = await money.requestJoin(inv.code, amount, (inv.trades ?? []).map((t) => t.symbol));
            setBusy(false);
            if (r.error || !r.data) return setError(r.error ?? "Couldn't send the request. Try again.");
            onClose();
            router.push(r.data.status === "joined" ? `/clubs/${r.data.slug}` : "/clubs");
            return;
          }
          requestJoin(inv.slug, amount);
          onClose();
          if (rule.open) router.push("/clubs");
        }}
        className="mt-4 w-full rounded-full bg-accent py-3 text-sm font-semibold text-accent-foreground transition disabled:opacity-40"
      >
        {rule.open ? `Join with ${usd(amount)}` : `Send request with ${usd(amount)}`}
      </button>
      {error && <p className="mt-2 text-sm text-loss">{error}</p>}
    </Sheet>
  );
}

/** Your join requests: waiting (with live votes), or turned down. */
export function JoinRequests({ className = "mt-8" }: { className?: string }) {
  const { requests } = useBooks();
  const shown = requests.filter((r) => r.state !== "approved");
  if (!shown.length) return null;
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
                    ? `Not approved · your ${usd(r.amount)} is back in your buying power`
                    : r.server
                      ? `Waiting for members to vote · ${usd(r.amount)} held`
                      : `Waiting for approval · ${r.yes} of ${r.needed} yes · ${usd(r.amount)} held`}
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
