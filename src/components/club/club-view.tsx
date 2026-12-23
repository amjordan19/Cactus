"use client";

import { createPortal } from "react-dom";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, ChevronLeft, Copy, LogOut, MessageCircle, Plane, Plus, Settings, UserMinus, UserPlus, X } from "lucide-react";
import { bookValue, isFunded, minStakeToVote, stakeNeeded, useBooks, type Book } from "@/lib/books";
import { quote } from "@/lib/holdings";
import { addInvite, addToClub, leaveClub, useLocalData, withdrawFromClub } from "@/lib/local-store";
import { money, useMoney } from "@/lib/club-server";
import { useNow } from "@/lib/vote-sim";
import { rulesOf } from "@/lib/tally";
import { clubSettingsKey, readSaved } from "@/lib/settings-store";
import { sampleVotes } from "@/lib/sample-chats";
import { handleFor } from "@/lib/people";
import { PriceChart } from "@/components/chart/price-chart";
import { BookActivity, BookHoldings } from "@/components/portfolio/book-sections";
import { BuyingPower, SectionTitle } from "@/components/portfolio/sections";
import { ClubProposals } from "@/components/proposals/club-proposals";
import { StockLogo } from "@/components/stocks/stock-logo";
import { initialsOf, toneOf } from "@/lib/tones";
import { cn } from "@/lib/cn";
import { DESCRIPTION_ID } from "@/components/club/club-preview";

const pill = "inline-flex items-center gap-1.5 rounded-full border border-border px-3.5 py-1.5 text-sm font-semibold hover:bg-surface-raised";

const pct = (x: number) => (x > 0 ? `${(x * 100).toFixed(x * 100 < 10 ? 1 : 0)}%` : "0%");
const usd = (x: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(x);

const useHydrated = () =>
  useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

/**
 * A club's page: chart, votes, holdings, activity, cash and members, with
 * Invite and Leave. Works for the sample clubs and for clubs you started or
 * joined on this device.
 */
export function ClubView({ slug }: { slug: string }) {
  const books = useBooks();
  const hydrated = useHydrated();
  const router = useRouter();
  const [sheet, setSheet] = useState<"invite" | "leave" | "add" | "withdraw" | null>(null);
  const [removing, setRemoving] = useState<{ id: string; name: string } | null>(null);
  useMoney(); // re-render when members, away hours or votes change
  const club = books.get(slug);
  // Server clubs: who each member is, whether they're away, and open removal votes.
  const people = hydrated && money.isServerClub(slug) ? money.membersOf(slug) : [];
  const personOf = (name: string) => people.find((p) => p.name === name);
  const awayOn = hydrated && readSaved(clubSettingsKey(slug))["club.awayMode"] !== "off";
  const minStake = club ? stakeNeeded(club) : 0;
  const about = hydrated ? (readSaved(clubSettingsKey(slug))[DESCRIPTION_ID] ?? "").trim() : "";

  if (!club || slug === "me")
    return hydrated ? (
      <div className="rounded-card border border-dashed border-border px-6 py-12 text-center">
        <p className="font-semibold">You&apos;re not in this club</p>
        <p className="mt-1 text-sm text-muted">You may have left it, or your request to join is still waiting.</p>
        <Link href="/clubs" className="mt-4 inline-block text-sm font-semibold underline">
          All clubs
        </Link>
      </div>
    ) : (
      <div className="h-96 animate-pulse rounded-card bg-surface-raised" />
    );

  return (
    <>
      <div className="mb-6 flex items-center justify-between gap-3">
        <Link href="/clubs" className="-ml-1 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-foreground">
          <ChevronLeft className="size-4" />
          <span className="max-[379px]:hidden">All clubs</span>
        </Link>
        <div className="flex items-center gap-2">
          <Link href={`/clubs/${slug}/settings`} aria-label="Club settings" className={pill}>
            <Settings className="size-4" />
            <span className="hidden sm:inline">Settings</span>
          </Link>
          <button type="button" onClick={() => setSheet("invite")} className={pill}>
            <UserPlus className="size-4" />
            Invite
          </button>
          {club.chat && (
            <Link href={`/messages/${slug}`} aria-label="Open chat" className={pill}>
              <MessageCircle className="size-4" />
              <span className="hidden sm:inline">Chat</span>
            </Link>
          )}
        </div>
      </div>

      <div className="mb-4">
        <PriceChart title={club.name} positions={club.holdings} account={club.account} book={slug} />
      </div>

      <div className="mb-10">
        <YourPart club={club} minStake={minStake} onAdd={() => setSheet("add")} onWithdraw={() => setSheet("withdraw")} />
      </div>

      {about && (
        <Link href={`/clubs/${slug}/settings#cs-about`} className="-mt-6 mb-10 block rounded-card border border-border bg-surface px-5 py-4 hover:bg-surface-raised/40">
          <p className="text-sm font-semibold">About</p>
          <p className="mt-1 text-[15px] whitespace-pre-line">{about}</p>
        </Link>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8">
        <div className="min-w-0 space-y-10">
          <section>
            <SectionTitle
              aside={
                <Link href={`/clubs/${slug}/propose`} className="inline-flex items-center gap-1 font-semibold text-foreground hover:underline">
                  <Plus className="size-4" /> New proposal
                </Link>
              }
            >
              Open votes
            </SectionTitle>
            <ClubProposals slug={slug} members={club.members.length} samples={club.local ? [] : sampleVotes(slug)} />
          </section>
          <BookHoldings book={slug} />
          <BookActivity book={slug} title="Club activity" />
        </div>
        <div className="min-w-0 space-y-10">
          <BuyingPower label="Cash ready to invest" amount={club.cash} />
          <section>
            <SectionTitle aside={`${club.members.length} ${club.members.length === 1 ? "member" : "members"}`}>Members</SectionTitle>
            <div className="rounded-card border border-border bg-surface">
              <ul className="divide-y divide-border">
                {club.members.map((m) => (
                  <li key={m} className="flex items-center gap-3 px-5 py-3">
                    {(() => {
                      const who = m === "You" ? undefined : personOf(m);
                      const handle = m === "You" ? "you" : (who?.handle ?? handleFor(m));
                      // eslint-disable-next-line @next/next/no-img-element
                      const photo = who?.avatar ? <img src={who.avatar} alt="" className="size-full rounded-full object-cover" /> : null;
                      const dot = cn("flex size-8 items-center justify-center rounded-full text-[11px] font-semibold", m === "You" ? "bg-navy text-white dark:bg-surface-raised dark:text-foreground" : toneOf(m));
                      return handle ? (
                        <>
                          <Link href={`/people/${handle}`} aria-label={`${m}'s profile`} className={dot}>
                            {m === "You" ? "Me" : (photo ?? initialsOf(m))}
                          </Link>
                          <Link href={`/people/${handle}`} className="flex-1 text-sm font-medium hover:underline">
                            {m}
                          </Link>
                        </>
                      ) : (
                        <>
                          <span className={dot}>{photo ?? initialsOf(m)}</span>
                          <span className="flex-1 text-sm font-medium">{m}</span>
                        </>
                      );
                    })()}
                    <span className="text-right">
                      <span className="block text-sm font-semibold tabular-nums">{pct(club.stakes[m] ?? 0)}</span>
                      {(club.stakes[m] ?? 0) < minStake && <span className="block text-[11px] text-subtle">Can&apos;t vote</span>}
                      {awayOn && personOf(m)?.away && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-subtle">
                          <Plane className="size-3" /> Away
                        </span>
                      )}
                    </span>
                    {m !== "You" && personOf(m) && club.members.length >= 3 && (
                      <button
                        type="button"
                        onClick={() => setRemoving({ id: personOf(m)!.id, name: m })}
                        aria-label={`Propose removing ${m}`}
                        title={`Propose removing ${m}`}
                        className="-mr-2 flex size-8 items-center justify-center rounded-full text-subtle hover:bg-surface-raised hover:text-loss"
                      >
                        <UserMinus className="size-4" />
                      </button>
                    )}
                  </li>
                ))}
                {club.invited.map((m) => (
                  <li key={m} className="flex items-center gap-3 px-5 py-3">
                    <span className="flex size-8 items-center justify-center rounded-full border border-dashed border-border-strong text-xs font-semibold text-muted">
                      {m[0]}
                    </span>
                    <span className="flex-1 text-sm text-muted">{m}</span>
                    <span className="text-xs text-subtle">Invited</span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => setSheet("invite")}
                className="flex w-full items-center gap-2 border-t border-border px-5 py-3 text-sm font-semibold hover:bg-surface-raised/60"
              >
                <UserPlus className="size-4" /> Invite friends
              </button>
            </div>
          </section>
          <button
            type="button"
            onClick={() => setSheet("leave")}
            className="flex w-full items-center justify-center gap-2 rounded-card border border-border py-3 text-sm font-semibold text-loss hover:bg-loss/5"
          >
            <LogOut className="size-4" /> Leave club
          </button>
        </div>
      </div>

      {removing && <RemoveSheet slug={slug} member={removing} onClose={() => setRemoving(null)} />}

      {sheet && (
        <Sheet onClose={() => setSheet(null)} title={sheet === "invite" ? `Invite to ${club.name}` : sheet === "add" ? "Add money" : sheet === "withdraw" ? "Withdraw" : `Leave ${club.name}?`}>
          {sheet === "invite" ? (
            <InvitePanel slug={slug} code={club.code ?? ""} />
          ) : sheet === "add" ? (
            <AddPanel club={club} onDone={() => setSheet(null)} />
          ) : sheet === "withdraw" ? (
            <WithdrawPanel club={club} minStake={minStake} onDone={() => setSheet(null)} onLeave={() => setSheet("leave")} />
          ) : (
            <div>
              {club.share > 0 && <p className="text-sm text-muted">Your stocks move to your own portfolio.</p>}
              <ul className={cn(club.share <= 0 && "hidden", "mt-4 divide-y divide-border rounded-xl border border-border text-sm")}>
                {club.holdings.map((h) => {
                  const q = quote(h);
                  return (
                    <li key={h.symbol} className="flex items-center justify-between gap-3 px-4 py-2.5">
                      <span>
                        {+(h.shares * club.share).toFixed(4)} {h.symbol}
                      </span>
                      <span className="tabular-nums">{usd(q.value * club.share)}</span>
                    </li>
                  );
                })}
                <li className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <span>Cash to your buying power</span>
                  <span className="tabular-nums">{usd(club.cash * club.share)}</span>
                </li>
                <li className="flex items-center justify-between gap-3 px-4 py-2.5 font-semibold">
                  <span>Total</span>
                  <span className="tabular-nums">{usd(bookValue(club).total * club.share)}</span>
                </li>
              </ul>
              <p className="mt-3 text-xs text-subtle">You&apos;ll lose its votes and chat.</p>
              <div className="mt-5 grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setSheet(null)} className="rounded-full border border-border py-2.5 text-sm font-semibold hover:bg-surface-raised">
                  Stay
                </button>
                <button
                  type="button"
                  onClick={() => {
                    leaveClub(
                      slug,
                      Math.round(bookValue(club).total * club.share * 100) / 100,
                      club.holdings.map((h) => ({ symbol: h.symbol, name: h.name, shares: Math.round(h.shares * club.share * 1e6) / 1e6, price: quote(h).price })),
                    );
                    router.push("/clubs");
                  }}
                  className="rounded-full bg-loss py-2.5 text-sm font-semibold text-white dark:text-black"
                >
                  Leave
                </button>
              </div>
            </div>
          )}
        </Sheet>
      )}
    </>
  );
}

/**
 * What's yours in a club: its worth in dollars beside your percentage. Tap it
 * to see your own shares of each stock, your cash, and what you put in.
 */
function YourPart({ club, minStake, onAdd, onWithdraw }: { club: Book; minStake: number; onAdd: () => void; onWithdraw: () => void }) {
  const [open, setOpen] = useState(false);
  const has = club.share > 0;
  const worth = bookValue(club).total * club.share;
  // Gain since you joined: what it's worth plus what you took out, less what you put in.
  const raw = has && club.paidIn != null ? worth + (club.takenOut ?? 0) - club.paidIn : null;
  const gain = raw != null && Math.abs(raw) < 0.005 ? 0 : raw;
  const voteNote = !isFunded(club)
    ? "Everyone can vote until someone adds money."
    : !has
      ? "Add money to vote."
      : club.share < minStake
        ? `You need ${pct(minStake)} to vote.`
        : null;
  const summary = (
    <>
      <span className="min-w-0 flex-1">
        <span className="block text-sm text-muted">Your part</span>
        <span className="mt-0.5 flex items-baseline gap-2 whitespace-nowrap">
          <span className="tabular text-2xl font-semibold tracking-tight">{usd(worth)}</span>
          <span className="tabular text-sm font-semibold text-muted">{pct(club.share)} of the club</span>
        </span>
        {gain != null && (
          <span className={cn("tabular mt-0.5 block text-sm font-semibold", gain > 0 ? "text-gain" : gain < 0 ? "text-loss" : "text-muted")}>
            {gain > 0 ? "+" : gain < 0 ? "−" : ""}
            {usd(Math.abs(gain))} <span className="font-normal text-muted">all time</span>
          </span>
        )}
      </span>
      {has && <ChevronDown className={cn("size-5 shrink-0 text-subtle transition-transform", open && "rotate-180")} />}
    </>
  );
  return (
    <section aria-label="Your part" className="overflow-hidden rounded-card border border-border bg-surface">
      {has ? (
        <button
          type="button"
          aria-expanded={open}
          aria-controls="your-part-details"
          onClick={() => setOpen(!open)}
          className="flex w-full items-center gap-3 px-5 py-4 text-left hover:bg-surface-raised/40"
        >
          {summary}
        </button>
      ) : (
        <div className="flex items-center gap-3 px-5 py-4">{summary}</div>
      )}
      {has && open && (
        <div id="your-part-details" className="border-t border-border">
          <ul className="divide-y divide-border">
            {club.holdings.map((h) => {
              const shares = +(h.shares * club.share).toFixed(4);
              return (
                <li key={h.symbol}>
                  <Link href={`/stocks/${h.symbol}`} className="flex items-center gap-4 px-5 py-3 hover:bg-surface-raised/60">
                    <StockLogo symbol={h.symbol} className="size-9" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{h.name}</span>
                      <span className="tabular block text-sm text-muted">
                        {shares} {shares === 1 ? "share" : "shares"}
                      </span>
                    </span>
                    <span className="tabular text-sm font-semibold">{usd(quote(h).value * club.share)}</span>
                  </Link>
                </li>
              );
            })}
            <li className="flex items-center justify-between gap-3 px-5 py-3 text-sm font-semibold">
              <span>Cash</span>
              <span className="tabular">{usd(club.cash * club.share)}</span>
            </li>
          </ul>
          {club.paidIn != null && (
            <dl className="tabular space-y-1.5 border-t border-border px-5 py-3 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted">You put in</dt>
                <dd>{usd(club.paidIn)}</dd>
              </div>
              {!!club.takenOut && (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">You took out</dt>
                  <dd>{usd(club.takenOut)}</dd>
                </div>
              )}
            </dl>
          )}
        </div>
      )}
      <div className={cn("px-5 pb-4", open && has && "border-t border-border pt-4")}>
        {voteNote && <p className="mb-3 text-sm text-muted">{voteNote}</p>}
        <div className={cn("grid gap-2", has && "grid-cols-2")}>
          <button type="button" onClick={onAdd} className="rounded-full bg-accent py-2.5 text-sm font-semibold text-accent-foreground">
            Add money
          </button>
          {has && (
            <button type="button" onClick={onWithdraw} className="rounded-full border border-border py-2.5 text-sm font-semibold hover:bg-surface-raised">
              Withdraw
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

/**
 * Adding money to a club you're in: type an amount, see what it buys (every
 * stock in the club's current mix, plus its part of the cash) and your new stake.
 */
function AddPanel({ club, onDone }: { club: Book; onDone: () => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const have = Math.max(0, Math.floor(useBooks().me.cash * 100 + 1e-6) / 100);
  const { total } = bookValue(club);
  const amount = Math.round(Number(text.replace(/[^0-9.]/g, "")) * 100) / 100 || 0;
  const tooMuch = amount > have;
  const ok = amount > 0 && !tooMuch;
  const part = total > 0 ? amount / total : 0;
  const after = ok ? (isFunded(club) ? (club.share * total + amount) / (total + amount) : 1) : club.share;
  const stocks = club.holdings.map((h) => ({ symbol: h.symbol, shares: Math.floor(h.shares * part * 1e6) / 1e6, price: quote(h).price })).filter((s) => s.shares > 0);
  const cash = amount - stocks.reduce((v, s) => v + s.shares * s.price, 0);
  // Others' stakes shrink; say so when someone would drop below the stake to vote.
  const min = Math.max(1e-9, minStakeToVote(club.slug, club.members.length));
  const losing = ok && isFunded(club) ? club.members.filter((m) => m !== "You" && (club.stakes[m] ?? 0) >= min && ((club.stakes[m] ?? 0) * total) / (total + amount) < min - 1e-9) : [];
  return (
    <div>
      <label className="block text-sm font-medium" htmlFor="add-amount">
        How much are you adding?
      </label>
      <div className={cn("mt-1.5 flex items-center rounded-xl border bg-surface px-3.5", tooMuch ? "border-loss" : "border-border focus-within:border-accent")}>
        <span className="text-lg text-muted">$</span>
        <input
          id="add-amount"
          inputMode="decimal"
          autoFocus
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="0"
          className="tabular h-12 min-w-0 flex-1 bg-transparent px-1 text-lg font-semibold outline-none"
        />
        <button type="button" onClick={() => setText(have.toFixed(2))} className="text-sm font-semibold text-muted hover:text-foreground">
          Max
        </button>
      </div>
      <p className={cn("mt-1.5 text-xs", tooMuch ? "text-loss" : "text-muted")}>Buying power: {usd(have)}</p>
      {ok && (
        <>
          <p className="mt-4 text-sm font-medium">{stocks.length ? "Buys more of the club's mix" : "Goes to cash ready to invest"}</p>
          <ul className="mt-1.5 max-h-[38dvh] divide-y divide-border overflow-y-auto rounded-xl border border-border text-sm">
            {stocks.map((s) => (
              <li key={s.symbol} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <span>
                  {+s.shares.toFixed(4)} {s.symbol}
                </span>
                <span className="tabular-nums">{usd(s.shares * s.price)}</span>
              </li>
            ))}
            <li className="flex items-center justify-between gap-3 px-4 py-2.5">
              <span>Cash</span>
              <span className="tabular-nums">{usd(Math.max(0, cash))}</span>
            </li>
          </ul>
          <p className="mt-3 flex items-center justify-between text-sm">
            <span className="text-muted">Your stake</span>
            <span className="font-semibold tabular-nums">
              {(club.share * 100).toFixed(1)}% → {(after * 100).toFixed(1)}%
            </span>
          </p>
        </>
      )}
      {losing.length > 0 && (
        <p className="mt-3 rounded-xl bg-loss/10 px-3.5 py-2.5 text-sm font-medium text-loss">
          {losing.join(", ")} would drop below the {(min * 100).toFixed(1)}% stake to vote.
        </p>
      )}
      {error && <p className="mt-3 text-sm text-loss">{error}</p>}
      <button
        type="button"
        disabled={busy || !ok}
        onClick={async () => {
          setBusy(true);
          setError("");
          const r = await addToClub(club.slug, amount, total, club.share, stocks);
          setBusy(false);
          if (r.error) setError(r.error);
          else onDone();
        }}
        className="mt-5 w-full rounded-full bg-accent py-3 text-sm font-semibold text-accent-foreground transition disabled:opacity-40"
      >
        {ok ? `Add ${usd(amount)}` : "Add money"}
      </button>
    </div>
  );
}

/** The calendar day in New York, as the server counts it. */
const nyDay = (t: number) => new Date(t).toLocaleDateString("en-US", { timeZone: "America/New_York" });

/**
 * Taking out part of your money: type an amount, see what moves to you and
 * what your stake becomes. All of it means leaving, so Max goes there.
 */
function WithdrawPanel({ club, minStake, onDone, onLeave }: { club: Book; minStake: number; onDone: () => void; onLeave: () => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const now = useNow();
  // One a day in each club; leaving still works.
  const used = (useLocalData().withdrawals ?? []).some((w) => w.slug === club.slug && nyDay(w.at) === nyDay(now));
  const { total } = bookValue(club);
  const mine = Math.round(total * club.share * 100) / 100;
  const amount = Math.round(Number(text.replace(/[^0-9.]/g, "")) * 100) / 100 || 0;
  const tooMuch = amount > mine;
  const all = amount === mine && mine > 0;
  const part = total > 0 && !tooMuch ? amount / total : 0;
  const after = part < 1 ? Math.max(0, (club.share - part) / (1 - part)) : 0;
  const losesVote = !all && amount > 0 && !tooMuch && club.share >= minStake && after < minStake;
  const stocks = club.holdings.map((h) => ({ symbol: h.symbol, name: h.name, shares: Math.round(h.shares * part * 1e6) / 1e6, price: quote(h).price })).filter((s) => s.shares > 0);
  return (
    <div>
      <label className="block text-sm font-medium" htmlFor="withdraw-amount">
        How much are you taking out?
      </label>
      <div className={cn("mt-1.5 flex items-center rounded-xl border bg-surface px-3.5", tooMuch ? "border-loss" : "border-border focus-within:border-accent")}>
        <span className="text-lg text-muted">$</span>
        <input
          id="withdraw-amount"
          inputMode="decimal"
          autoFocus
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="0"
          className="tabular h-12 min-w-0 flex-1 bg-transparent px-1 text-lg font-semibold outline-none"
        />
        <button type="button" onClick={() => setText(mine.toFixed(2))} className="text-sm font-semibold text-muted hover:text-foreground">
          Max
        </button>
      </div>
      <p className={cn("mt-1.5 text-xs", tooMuch ? "text-loss" : "text-muted")}>You have {usd(mine)} in this club. One withdrawal a day.</p>
      {amount > 0 && !tooMuch && !all && (
        <>
          <p className="mt-4 text-sm font-medium">Moves to your own portfolio</p>
          <ul className="mt-1.5 divide-y divide-border rounded-xl border border-border text-sm">
            {stocks.map((s) => (
              <li key={s.symbol} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <span>
                  {+s.shares.toFixed(4)} {s.symbol}
                </span>
                <span className="tabular-nums">{usd(s.shares * s.price)}</span>
              </li>
            ))}
            <li className="flex items-center justify-between gap-3 px-4 py-2.5">
              <span>Cash</span>
              <span className="tabular-nums">{usd(club.cash * part)}</span>
            </li>
          </ul>
          <p className="mt-3 flex items-center justify-between text-sm">
            <span className="text-muted">Your stake</span>
            <span className="font-semibold tabular-nums">
              {(club.share * 100).toFixed(1)}% → {(after * 100).toFixed(1)}%
            </span>
          </p>
        </>
      )}
      {losesVote && (
        <p className="mt-3 rounded-xl bg-loss/10 px-3.5 py-2.5 text-sm font-medium text-loss">
          You need a {(minStake * 100).toFixed(1)}% stake to keep voting.
        </p>
      )}
      {used && !all && <p className="mt-3 text-sm font-medium text-loss">You already withdrew today. Try again tomorrow.</p>}
      {all && <p className="mt-3 text-sm text-muted">That&apos;s everything, so you&apos;d leave the club.</p>}
      {error && <p className="mt-3 text-sm text-loss">{error}</p>}
      <button
        type="button"
        disabled={busy || tooMuch || !amount || (used && !all)}
        onClick={async () => {
          if (all) return onLeave();
          setBusy(true);
          setError("");
          const r = await withdrawFromClub(club.slug, amount, total, club.share, stocks);
          setBusy(false);
          if (r.error) setError(r.error);
          else onDone();
        }}
        className="mt-5 w-full rounded-full bg-accent py-3 text-sm font-semibold text-accent-foreground transition disabled:opacity-40"
      >
        {all ? "Continue to leave" : losesVote ? "Withdraw anyway" : amount > 0 && !tooMuch ? `Withdraw ${usd(amount)}` : "Withdraw"}
      </button>
    </div>
  );
}

/** Proposing to remove a member: the club votes under its Big decisions rule. */
function RemoveSheet({ slug, member, onClose }: { slug: string; member: { id: string; name: string }; onClose: () => void }) {
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const rules = rulesOf(slug);
  const bar = rules.big === "unanimous" ? "everyone else to vote yes" : rules.approval === "majority" ? "a majority yes" : rules.approval === "unanimous" ? "everyone else to vote yes" : `${rules.approval}% yes`;
  return (
    <Sheet onClose={onClose} title={`Remove ${member.name}?`}>
      <p className="text-sm text-muted">
        Needs {bar}. If it passes, {member.name} gets their stocks and cash.
      </p>
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        rows={3}
        maxLength={500}
        placeholder="Tell the club why (optional)"
        className="mt-4 w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-[15px] outline-none focus:border-accent"
      />
      {error && <p className="mt-2 text-sm text-loss">{error}</p>}
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button type="button" onClick={onClose} className="rounded-full border border-border py-2.5 text-sm font-semibold hover:bg-surface-raised">
          Cancel
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            const r = await money.proposeRemoval(slug, member.id, note.trim());
            setBusy(false);
            if (r.error) return setError(r.error);
            onClose();
          }}
          className="rounded-full bg-loss py-2.5 text-sm font-semibold text-white disabled:opacity-50 dark:text-black"
        >
          Start the vote
        </button>
      </div>
    </Sheet>
  );
}

/** Invite code to share, plus inviting someone by name. */
function InvitePanel({ slug, code }: { slug: string; code: string }) {
  const [copied, setCopied] = useState(false);
  const [name, setName] = useState("");
  const [sent, setSent] = useState("");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`Join my club on Cactus with code ${code}`);
    } catch {}
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };
  return (
    <div>
      <p className="text-sm text-muted">Friends enter this under Clubs › Join.</p>
      <div className="mt-3 flex items-center gap-2">
        <span className="tabular flex-1 rounded-xl bg-surface-raised px-4 py-3 text-center font-mono text-xl font-semibold tracking-[0.3em]">{code}</span>
        <button type="button" onClick={copy} className="flex h-12 items-center gap-1.5 rounded-xl bg-accent px-4 text-sm font-semibold text-accent-foreground">
          {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <form
        className="mt-6"
        onSubmit={(e) => {
          e.preventDefault();
          const n = name.trim();
          if (!n) return;
          addInvite(slug, n);
          setSent(n);
          setName("");
        }}
      >
        <label className="text-sm font-semibold" htmlFor="invite-name">
          Or invite by name
        </label>
        <div className="mt-1.5 flex gap-2">
          <input
            id="invite-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Friend's name"
            className="h-11 flex-1 rounded-xl border border-border bg-surface px-3.5 text-[15px] outline-none focus:border-accent"
          />
          <button type="submit" disabled={!name.trim()} className="rounded-xl border border-border px-4 text-sm font-semibold hover:bg-surface-raised disabled:opacity-50">
            Invite
          </button>
        </div>
        {sent && <p className="mt-2 text-sm text-gain">Invited {sent}. They show as invited until they join.</p>}
      </form>
    </div>
  );
}

/** A bottom sheet on phones, a centered dialog on larger screens. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  // Rendered on <body> so no parent card (overflow, stacking) can clip or cover it.
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-3xl bg-surface p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-xl sm:rounded-3xl"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="flex size-8 items-center justify-center rounded-full bg-surface-raised text-muted hover:text-foreground">
            <X className="size-4" />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

/** "‹ Club name" back to a club, for its sub-pages. */
export function ClubBackLink({ slug }: { slug: string }) {
  const club = useBooks().get(slug);
  return (
    <Link href={`/clubs/${slug}`} className="-ml-1 mb-5 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-foreground">
      <ChevronLeft className="size-4" />
      {club?.name ?? "Club"}
    </Link>
  );
}
