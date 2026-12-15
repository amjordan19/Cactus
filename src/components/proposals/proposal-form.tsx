"use client";

import { useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/cn";
import { addProposal, useLocalData } from "@/lib/local-store";
import { bookValue, majority, nameOf, priceOf, useBooks } from "@/lib/books";
import { barLabel, countWord, proposalsToday, rulesOf } from "@/lib/tally";
import { useNow } from "@/lib/vote-sim";
import { TickerPicker } from "@/components/stocks/ticker-picker";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
type Stock = { symbol: string; name: string; price: number };
type ClubInfo = {
  slug: string;
  name: string;
  cash: number;
  /** Cash a buy can use: club cash above the cash reserve. */
  spendable: number;
  reserve: number;
  reservePct: number;
  needed: number;
  bar: string;
  perDay: number | null;
  holdings: { symbol: string; shares: number }[];
};

const stockOf = (symbol: string): Stock => ({ symbol, name: nameOf(symbol), price: priceOf(symbol) });

/** A trade picked on a stock page, waiting to be proposed. */
const DRAFT_KEY = "cactus.draft.v1";
export function saveDraft(d: { symbol: string; action: "Buy" | "Sell"; club?: string }) {
  try {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(d));
  } catch {}
}
function takeDraft(): { symbol: string; action: "Buy" | "Sell"; club?: string } | null {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    sessionStorage.removeItem(DRAFT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/**
 * New proposal. Buys are capped by the club's cash on hand; sells only offer
 * what the club owns, up to the shares it holds. Posts to the club chat.
 * `only` limits it to one club (the club's own New proposal page).
 */
export function ProposalForm({ only }: { only?: string }) {
  const router = useRouter();
  const books = useBooks();
  const clubs: ClubInfo[] = books.clubs
    .filter((c) => !only || c.slug === only)
    .map((c) => {
      const r = rulesOf(c.slug);
      const reserve = r.reserve * bookValue(c).total;
      return {
        slug: c.slug,
        name: c.name,
        cash: c.cash,
        spendable: Math.max(0, c.cash - reserve),
        reserve,
        reservePct: r.reserve,
        needed: majority(c.members.length),
        bar: r.approval,
        perDay: r.perDay,
        holdings: c.holdings,
      };
    });
  const data = useLocalData();
  const now = useNow();
  const [draft] = useState(() => (typeof window === "undefined" ? null : takeDraft()));
  const [slug, setSlug] = useState(only ?? draft?.club ?? clubs[0]?.slug ?? "");
  const [action, setAction] = useState<"Buy" | "Sell">(draft?.action ?? "Buy");
  const [symbol, setSymbol] = useState(draft?.symbol ?? "");
  const [shares, setShares] = useState("1");
  const [note, setNote] = useState("");
  const [reviewing, setReviewing] = useState(false);

  if (!clubs.length)
    return (
      <div className="max-w-lg rounded-card border border-dashed border-border px-5 py-8 text-center">
        <p className="text-sm font-semibold">You&apos;re not in a club yet</p>
        <p className="mt-1 text-sm text-muted">
          Start or join one to propose {draft?.symbol ? `${draft.symbol} and other trades` : "trades"} for your club to vote on.
        </p>
        <div className="mx-auto mt-5 grid max-w-xs grid-cols-2 gap-2">
          <Link href="/clubs/new" className="rounded-full bg-accent py-2.5 text-sm font-semibold text-accent-foreground">
            Start a club
          </Link>
          <Link href="/clubs/join" className="rounded-full border border-border py-2.5 text-sm font-semibold hover:bg-surface-raised">
            Join a club
          </Link>
        </div>
      </div>
    );

  const club = clubs.find((c) => c.slug === slug) ?? clubs[0];
  const owned = club.holdings.filter((h) => h.shares > 0);
  // Buy: whatever was searched. Sell: only what the club owns.
  const stock = !symbol ? undefined : action === "Buy" || owned.some((h) => h.symbol === symbol) ? stockOf(symbol) : undefined;
  const held = owned.find((h) => h.symbol === stock?.symbol)?.shares ?? 0;
  const max = !stock ? 0 : action === "Buy" ? Math.floor(club.spendable / stock.price) : held;
  const atLimit = club.perDay !== null && !!now && proposalsToday(data.proposals, club.slug, now) >= club.perDay;
  const n = Math.max(0, Math.floor(Number(shares) || 0));
  const total = stock ? n * stock.price : 0;
  const over = !!stock && n > max;
  const ok = !!stock && n > 0 && !over && !atLimit;

  const field = "mt-1.5 w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-[15px] outline-none focus:border-border-strong";

  function pickAction(a: "Buy" | "Sell") {
    setAction(a);
    setShares("1");
    if (a === "Sell" && !owned.some((h) => h.symbol === symbol)) setSymbol("");
  }

  if (reviewing && stock) {
    return (
      <div className="max-w-lg">
        <div className="rounded-card border border-border bg-surface p-5">
          <p className="text-xs font-semibold tracking-wide text-muted uppercase">Review your proposal</p>
          <p className="mt-1 text-sm">
            To <span className="font-semibold">{club.name}</span>
          </p>
          <p className="mt-2 text-xl font-semibold">
            <span className={action === "Buy" ? "text-gain" : "text-loss"}>{action}</span> {n} {stock.symbol}
          </p>
          <p className="text-sm text-muted">{stock.name}</p>
          <dl className="mt-4 space-y-2 text-sm">
            {[
              ["Price", usd.format(stock.price)],
              [action === "Buy" ? "Estimated cost" : "Estimated proceeds", usd.format(total)],
              [action === "Buy" ? "Cash left after" : "Shares left after", action === "Buy" ? usd.format(club.cash - total) : String(held - n)],
              ["Needs to pass", barLabel(club.bar)],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4">
                <dt className="text-muted">{k}</dt>
                <dd className="tabular text-right font-medium">{v}</dd>
              </div>
            ))}
          </dl>
          {note.trim() && <p className="mt-4 rounded-xl bg-surface-raised/60 px-3.5 py-2.5 text-sm">&ldquo;{note.trim()}&rdquo;</p>}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setReviewing(false)}
            className="rounded-full border border-border py-3 text-sm font-semibold hover:bg-surface-raised"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={() => {
              addProposal({ club: club.slug, action, symbol: stock.symbol, shares: n, price: stock.price, note: note.trim(), yes: 0, no: 0, needed: club.needed });
              router.push(books.get(club.slug)?.chat ? `/messages/${club.slug}` : `/clubs/${club.slug}`);
            }}
            className="rounded-full bg-navy py-3 text-sm font-semibold text-white dark:bg-foreground dark:text-black"
          >
            Confirm proposal
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      className="max-w-lg space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!ok) return;
        setReviewing(true);
        window.scrollTo(0, 0);
      }}
    >
      {!only && (
        <fieldset>
          <legend className="text-sm font-medium">Club</legend>
          <div className="mt-1.5 space-y-2">
            {clubs.map((c) => {
              const on = c.slug === club.slug;
              return (
                <button
                  key={c.slug}
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    if (on) return;
                    setSlug(c.slug);
                    setAction("Buy");
                    setShares("1");
                  }}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors",
                    on ? "border-accent bg-accent/5 ring-1 ring-accent" : "border-border bg-surface hover:bg-surface-raised",
                  )}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold">{c.name}</span>
                    <span className="tabular block text-xs text-muted">Can spend {usd.format(c.spendable)}</span>
                  </span>
                  <span
                    className={cn(
                      "flex size-5 shrink-0 items-center justify-center rounded-full border",
                      on ? "border-accent bg-accent text-accent-foreground" : "border-border-strong",
                    )}
                  >
                    {on && <Check className="size-3.5" strokeWidth={3} />}
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>
      )}
      <div className="inline-flex rounded-full bg-surface-raised p-1">
        {(["Buy", "Sell"] as const).map((a) => (
          <button
            key={a}
            type="button"
            aria-pressed={action === a}
            disabled={a === "Sell" && !owned.length}
            onClick={() => pickAction(a)}
            className={cn(
              "rounded-full px-6 py-1.5 text-sm font-semibold transition-colors disabled:opacity-40",
              action === a ? (a === "Buy" ? "bg-gain text-white dark:text-black" : "bg-loss text-white dark:text-black") : "text-muted",
            )}
          >
            {a}
          </button>
        ))}
      </div>
      <div className="block text-sm font-medium">
        Stock
        <TickerPicker
          key={`${club.slug}-${action}`}
          value={stock?.symbol ?? ""}
          onPick={(sym) => {
            setSymbol(sym);
            setShares("1");
          }}
          only={action === "Sell" ? owned.map((h) => h.symbol) : undefined}
          note={action === "Sell" ? (sym) => `club owns ${owned.find((h) => h.symbol === sym)?.shares ?? 0}` : undefined}
        />
      </div>
      <label className="block text-sm font-medium">
        <span className="flex justify-between">
          Shares
          <button type="button" onClick={() => setShares(String(max))} className="text-xs font-semibold text-muted hover:text-foreground">
            Max {max}
          </button>
        </span>
        <input
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          placeholder="Type a number"
          value={shares}
          onChange={(e) => setShares(e.target.value.replace(/[^0-9]/g, ""))}
                onFocus={(e) => e.currentTarget.select()}
          className={cn(field, "tabular", over && "border-loss")}
        />
      </label>
      <label className="block text-sm font-medium">
        Why? <span className="font-normal text-muted">(optional)</span>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder="Tell the club why" className={field} />
      </label>
      <div className="rounded-xl bg-surface-raised/60 px-4 py-3 text-sm">
        <div className="flex justify-between">
          <span className="text-muted">Price</span>
          <span className="tabular">{stock ? usd.format(stock.price) : "—"}</span>
        </div>
        <div className="mt-1 flex justify-between font-semibold">
          <span>Estimated {action === "Buy" ? "cost" : "proceeds"}</span>
          <span className="tabular">{usd.format(total)}</span>
        </div>
        <div className="mt-1 flex justify-between gap-3 text-xs text-muted">
          <span className="min-w-0">
            {action === "Buy"
              ? `Can spend ${usd.format(club.spendable)}${club.reservePct ? ` (${Math.round(club.reservePct * 100)}% kept in reserve)` : ""}`
              : `Club owns ${held} ${stock?.symbol ?? ""}`}
          </span>
          <span className="shrink-0 whitespace-nowrap">Needs {barLabel(club.bar).toLowerCase()}</span>
        </div>
        {over && (
          <p className="mt-2 text-xs font-semibold text-loss">
            {action === "Buy"
              ? `With ${usd.format(club.reserve)} kept as the cash reserve, the club can buy at most ${max} ${max === 1 ? "share" : "shares"}.`
              : `The club only owns ${held} ${held === 1 ? "share" : "shares"}.`}
          </p>
        )}
      </div>
      {atLimit && (
        <p className="rounded-xl bg-surface-raised/60 px-4 py-3 text-sm text-muted">
          You&apos;ve made your {countWord(club.perDay ?? 0)} {club.perDay === 1 ? "proposal" : "proposals"} for today in {club.name}. You can
          propose again tomorrow.
        </p>
      )}
      <button
        type="submit"
        disabled={!ok}
        className="w-full rounded-full bg-navy py-3 text-sm font-semibold text-white transition-opacity disabled:opacity-40 dark:bg-foreground dark:text-black"
      >
        Review proposal
      </button>
    </form>
  );
}
