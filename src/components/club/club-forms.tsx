"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronLeft, ChevronRight, Globe, Ticket, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { inviteValue, joinRule, minStakeToVote, priceOf, useBooks } from "@/lib/books";
import { StockLogo } from "@/components/stocks/stock-logo";
import { addClub, addInvite, cancelJoin, rejoinClub, requestJoin } from "@/lib/local-store";
import { Sheet } from "@/components/club/club-view";
import { othersIn, sampleInvites, type SampleInvite } from "@/lib/sample-invites";
import { SettingsForm } from "@/components/settings/settings-form";
import { ClubRulesList } from "@/components/club/club-rules-list";
import { allTimeOf, ClubPreview, DESCRIPTION_ID, DESCRIPTION_MAX, holdingsOf } from "@/components/club/club-preview";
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
  const [about, setAbout] = useState("");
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
  const ok = name.trim().length >= 2 && !tooMuch;
  const changed = clubSettingsSections.reduce((n, sec) => n + changedIn(sec, rules), 0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const withAbout = (rules: Record<string, string>) => (about.trim() ? { ...rules, [DESCRIPTION_ID]: about.trim() } : rules);

  const addFriend = () => {
    const f = friend.trim();
    if (f && !friends.includes(f)) setFriends([...friends, f]);
    setFriend("");
  };

  return (
    <div className="max-w-lg">
      <Back href="/clubs" label="Clubs" />
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">New club</h1>
      <p className="mt-1.5 mb-8 text-sm text-muted">After you create it, rules only change by vote.</p>
      <form
        className="space-y-7"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!ok || busy) return;
          if (money.live()) {
            // The server takes the cash from your buying power and makes the club, its code and its chat.
            setBusy(true);
            setError("");
            const r = await money.createClub(name.trim(), start, withAbout(readSaved(DRAFT_KEY)));
            setBusy(false);
            if (r.error || !r.data) return setError(r.error ?? "Couldn't create the club. Try again.");
            writeSaved({}, DRAFT_KEY);
            friends.forEach((f) => addInvite(r.data!.slug, f));
            router.push(`/clubs/${r.data.slug}`);
            return;
          }
          const slug = addClub({ name: name.trim(), members: ["You"], start, paidIn: start, share: start > 0 ? 1 : 0 });
          writeSaved(withAbout(readSaved(DRAFT_KEY)), clubSettingsKey(slug));
          writeSaved({}, DRAFT_KEY);
          friends.forEach((f) => addInvite(slug, f));
          router.push(`/clubs/${slug}`);
        }}
      >
        <label className="block text-sm font-medium">
          Club name
          <input className={cn(field, "mt-1.5")} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Friday Night Fund" maxLength={40} />
        </label>

        <label className="block text-sm font-medium">
          Description <span className="font-normal text-muted">(optional)</span>
          <textarea
            className="mt-1.5 block min-h-24 w-full resize-y rounded-xl border border-border bg-surface px-3.5 py-3 text-[15px] outline-none focus:border-accent"
            value={about}
            onChange={(e) => setAbout(e.target.value)}
            placeholder="What the club is about, e.g. long-term tech holds"
            maxLength={DESCRIPTION_MAX}
          />
        </label>

        <div>
          <label className="text-sm font-medium" htmlFor="start-amount">
            How much are you putting in? <span className="font-normal text-muted">(optional)</span>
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
            Buying power: <span className="tabular font-semibold text-foreground">{usd(Math.max(0, cash))}</span>. You can add money later.
          </p>
          {tooMuch && <p className="mt-1 text-sm text-loss">That&apos;s more than your buying power.</p>}
          {cash < 0.01 && (
            <p className="mt-1 text-sm whitespace-nowrap text-muted">
              No buying power yet.{" "}
              <Link href="/individual" className="font-semibold underline">
                Redeem a code
              </Link>
            </p>
          )}
        </div>

        <div>
          <p className="text-sm font-medium">Club rules</p>
          <p className="mt-0.5 text-xs text-muted">
            {changed === 0 ? "All defaults" : `${changed} changed`}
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
                      {sec.description && <span className="block text-xs text-muted">{sec.description}</span>}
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
          <p className="mt-1.5 text-xs text-muted">You&apos;ll get an invite code next.</p>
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
  const [open, setOpenInv] = useState<{ inv: SampleInvite; settings: Record<string, string> } | null>(null);
  const [joining, setJoining] = useState(false);
  const setOpen = (inv: SampleInvite, settings?: Record<string, string>) =>
    setOpenInv({ inv, settings: settings ?? readSaved(clubSettingsKey(inv.slug)) });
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
      return setOpen(
        {
        slug: club.slug,
        code: c,
        name: club.name,
        from: "",
        blurb: "",
        members: [...club.members, "You"],
        start: club.cash_cents / 100,
        trades: club.holdings.map((h) => ({ symbol: h.symbol, shares: Number(h.shares), price: 0, at: 0 })),
        server: { id: "", stakes: {}, cash: club.cash_cents / 100 },
        ...(club.paid_in_cents != null && { paidInTotal: club.paid_in_cents / 100 }),
        ...(club.created_at && { since: Date.parse(club.created_at) }),
        ...(club.history && {
          history: {
            start: club.history.start_cents / 100,
            trades: club.history.trades.map((t) => ({ symbol: t.symbol, shares: Number(t.shares), price: t.price_cents / 100, t: Date.parse(t.at) })),
            deposits: club.history.flows.map((f) => ({ amount: f.amount_cents / 100, t: Date.parse(f.at) })),
          },
        }),
        },
        club.settings ?? {},
      );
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

  if (open)
    return (
      <>
        <ClubPreview inv={open.inv} settings={open.settings} onBack={() => setOpenInv(null)} onJoin={() => setJoining(true)} />
        {joining && <JoinSheet inv={open.inv} onClose={() => setJoining(false)} />}
      </>
    );

  return (
    <div className="max-w-lg">
      <Back href="/clubs" label="Clubs" />
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Join a club</h1>
      <p className="mt-1.5 mb-6 text-sm text-muted">Enter the code a friend shared with you{live ? ", or pick a public club below" : ""}.</p>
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
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-semibold tracking-tight">Invites</h2>
          <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
            {pending.map((i) => (
              <li key={i.slug}>
                <button type="button" onClick={() => setOpen(i)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left hover:bg-surface-raised/40">
                  <span className="icon-chip size-10 rounded-xl">
                    <Ticket className="size-[18px]" strokeWidth={1.75} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{i.name}</span>
                    <span className="mt-0.5 block truncate text-xs text-muted">
                      From {i.from} · {othersIn(i).length} members
                    </span>
                  </span>
                  <AllTime ratio={allTimeOf(i).ratio} />
                  <ChevronRight className="size-4 shrink-0 text-subtle" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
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
    <section className="mt-8">
      <h2 className="mb-2.5 text-lg font-semibold tracking-tight">Public clubs</h2>
      {list === undefined ? (
        <div className="h-24 animate-pulse rounded-card bg-surface-raised" />
      ) : shown.length ? (
        <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
          {shown.map((c) => (
            <li key={c.slug}>
              <button type="button" onClick={() => onPick(c.code)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left hover:bg-surface-raised/40">
                <span className="icon-chip size-10 rounded-xl">
                  <Globe className="size-[18px]" strokeWidth={1.75} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{c.name}</span>
                  {c.description && <span className="mt-0.5 line-clamp-2 text-sm text-muted">{c.description}</span>}
                  <span className="mt-0.5 block truncate text-xs text-muted">
                    {c.members} {c.members === 1 ? "member" : "members"} · {c.open ? "Anyone can join" : "Request to join"}
                  </span>
                </span>
                <AllTime ratio={publicReturn(c)} />
                <ChevronRight className="size-4 shrink-0 text-subtle" />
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

const pct = (x: number) => `${(x * 100).toFixed(2)}%`;

/** A club's all-time return, "+3.9%" over "all time"; nothing while it isn't known. */
function AllTime({ ratio }: { ratio: number | null }) {
  if (ratio == null) return null;
  const up = ratio >= 0;
  return (
    <span className="shrink-0 text-right">
      <span className={cn("tabular block text-sm font-semibold", up ? "text-gain" : "text-loss")}>
        {up ? "+" : "−"}
        {(Math.abs(ratio) * 100).toFixed(2)}%
      </span>
      <span className="block text-[11px] text-muted">all time</span>
    </span>
  );
}

/** A public club's all-time return, from its cash, holdings and money put in (needs 0012). */
function publicReturn(c: { cash_cents?: number; paid_in_cents?: number; holdings?: { symbol: string; shares: number }[] }) {
  if (c.cash_cents == null || !c.paid_in_cents || !c.holdings) return null;
  const value = c.cash_cents / 100 + c.holdings.reduce((v, h) => v + Number(h.shares) * priceOf(h.symbol), 0);
  const paid = c.paid_in_cents / 100;
  return (value - paid) / paid;
}

/** What your money buys: the club's stocks and cash, in the mix it holds now. */
function YourMoneyBuys({ inv, value, amount }: { inv: SampleInvite; value: number; amount: number }) {
  const { rows, cash } = holdingsOf(inv, value);
  if (!(amount > 0 && value > 0)) return null;
  const part = (x: number) => x / value;
  return (
    <ul className="mt-3 divide-y divide-border rounded-xl border border-border text-sm">
      {rows.map((r) => (
        <li key={r.symbol} className="flex items-center gap-3 px-3.5 py-2">
          <StockLogo symbol={r.symbol} className="size-7 shrink-0" />
          <span className="flex-1 font-semibold">{r.symbol}</span>
          <span className="tabular text-gain">+{+((r.shares * amount) / value).toFixed(4)} shares</span>
        </li>
      ))}
      <li className="flex items-center gap-3 px-3.5 py-2">
        <span className="flex-1 font-semibold">Cash</span>
        <span className="tabular text-gain">+{usd(amount * part(cash))}</span>
      </li>
    </ul>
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
  // Nobody has money in the club yet, so you can join without any too.
  const empty = value <= 0;
  const ok = (amount > 0 || empty) && !tooMuch && !busy;
  return (
    <Sheet title={`Join ${inv.name}`} onClose={onClose}>
      <label className="block text-sm font-medium" htmlFor="join-amount">
        How much are you putting in? {empty && <span className="font-normal text-muted">(optional)</span>}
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
      <p className="mt-1.5 text-xs text-muted">You have {usd(Math.max(0, cash))}.</p>
      {tooMuch && <p className="mt-1 text-sm text-loss">That&apos;s more than your buying power.</p>}
      <YourMoneyBuys inv={inv} value={value} amount={amount} />

      {!empty && <div className="mt-4 rounded-xl border border-border px-4 py-3">
        <p className="text-sm">
          Your stake: <span className="tabular text-lg font-semibold">{pct(stake)}</span>
        </p>
        <p className={cn("mt-1 text-xs", amount > 0 && stake < min ? "text-loss" : "text-muted")}>
          Put in at least {usd(minAmount)} to vote.
        </p>
      </div>}
      {empty && <p className="mt-3 text-sm text-muted">No one has put money in yet. You can add some later.</p>}

      <p className="mt-4 text-xs text-muted">
        {rule.open
          ? "You join right away."
          : `Needs ${rule.needed} of ${existing} members to approve.`}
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
        {rule.open ? "Join" : "Send request"}
        {amount > 0 || !empty ? ` with ${usd(amount)}` : ""}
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
                    ? `Not approved${r.amount > 0 ? ` · ${usd(r.amount)} returned` : ""}`
                    : r.server
                      ? `Waiting for members to vote${r.amount > 0 ? ` · ${usd(r.amount)} held` : ""}`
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
