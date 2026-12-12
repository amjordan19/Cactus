"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/cn";
import { addProposal } from "@/lib/local-store";
import { majority, nameOf, priceOf, useBooks } from "@/lib/books";
import { catalogSymbols } from "@/lib/catalog";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
type Stock = { symbol: string; name: string; price: number };
type ClubInfo = { slug: string; name: string; cash: number; needed: number; holdings: { symbol: string; shares: number }[] };

/** Every stock you can propose: the catalog plus anything a club owns. */
function stockList(held: string[]): Stock[] {
  const syms = [...new Set(["SPY", "QQQ", "VTI", ...catalogSymbols, ...held])];
  return syms.map((symbol) => ({ symbol, name: nameOf(symbol), price: priceOf(symbol) })).sort((a, b) => a.symbol.localeCompare(b.symbol));
}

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
    .map((c) => ({ slug: c.slug, name: c.name, cash: c.cash, needed: majority(c.members.length), holdings: c.holdings }));
  const stocks = useMemo(() => stockList(books.clubs.flatMap((c) => c.holdings.map((h) => h.symbol))), [books.clubs]);
  const [draft] = useState(() => (typeof window === "undefined" ? null : takeDraft()));
  const [slug, setSlug] = useState(only ?? draft?.club ?? clubs[0]?.slug ?? "");
  const [action, setAction] = useState<"Buy" | "Sell">(draft?.action ?? "Buy");
  const [symbol, setSymbol] = useState(draft?.symbol ?? "SPY");
  const [shares, setShares] = useState("1");
  const [note, setNote] = useState("");
  const [reviewing, setReviewing] = useState(false);

  if (!clubs.length)
    return (
      <p className="max-w-lg rounded-card border border-dashed border-border px-5 py-8 text-center text-sm text-muted">
        Join or start a club to propose trades.
      </p>
    );

  const club = clubs.find((c) => c.slug === slug) ?? clubs[0];
  const owned = club.holdings.filter((h) => h.shares > 0);
  const choices = action === "Buy" ? stocks : stocks.filter((s) => owned.some((h) => h.symbol === s.symbol));
  const stock = choices.find((s) => s.symbol === symbol) ?? choices[0];
  const held = owned.find((h) => h.symbol === stock?.symbol)?.shares ?? 0;
  const max = !stock ? 0 : action === "Buy" ? Math.floor(club.cash / stock.price) : held;
  const n = Math.max(0, Math.floor(Number(shares) || 0));
  const total = stock ? n * stock.price : 0;
  const over = n > max;
  const ok = !!stock && n > 0 && !over;

  const field = "mt-1.5 w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-[15px] outline-none focus:border-border-strong";

  function pickAction(a: "Buy" | "Sell") {
    setAction(a);
    setShares("1");
    if (a === "Sell" && owned[0] && !owned.some((h) => h.symbol === symbol)) setSymbol(owned[0].symbol);
  }

  if (reviewing && stock) {
    return (
      <div className="max-w-lg">
        <div className="rounded-card border border-border bg-surface p-5">
          <p className="text-xs font-semibold tracking-wide text-muted uppercase">Review your proposal</p>
          <p className="mt-2 text-xl font-semibold">
            <span className={action === "Buy" ? "text-gain" : "text-loss"}>{action}</span> {n} {stock.symbol}
          </p>
          <p className="text-sm text-muted">{stock.name}</p>
          <dl className="mt-4 space-y-2 text-sm">
            {[
              ["Club", club.name],
              ["Price", usd.format(stock.price)],
              [action === "Buy" ? "Estimated cost" : "Estimated proceeds", usd.format(total)],
              [action === "Buy" ? "Cash left after" : "Shares left after", action === "Buy" ? usd.format(club.cash - total) : String(held - n)],
              ["Needs to pass", `${club.needed} yes votes`],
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
      {clubs.length > 1 && (
        <label className="block text-sm font-medium">
          Club
          <select
            value={slug}
            onChange={(e) => {
              setSlug(e.target.value);
              setAction("Buy");
              setShares("1");
            }}
            className={field}
          >
            {clubs.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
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
      <label className="block text-sm font-medium">
        Stock
        <select value={stock?.symbol} onChange={(e) => setSymbol(e.target.value)} className={field}>
          {choices.map((s) => (
            <option key={s.symbol} value={s.symbol}>
              {s.symbol} · {s.name}
              {action === "Sell" ? ` · club owns ${owned.find((h) => h.symbol === s.symbol)?.shares}` : ""}
            </option>
          ))}
        </select>
      </label>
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
        <div className="mt-1 flex justify-between text-xs text-muted">
          <span>{action === "Buy" ? `Club cash ${usd.format(club.cash)}` : `Club owns ${held} ${stock?.symbol ?? ""}`}</span>
          <span>{club.needed} yes votes pass it</span>
        </div>
        {over && (
          <p className="mt-2 text-xs font-semibold text-loss">
            {action === "Buy"
              ? `The club's cash covers at most ${max} ${max === 1 ? "share" : "shares"}.`
              : `The club only owns ${held} ${held === 1 ? "share" : "shares"}.`}
          </p>
        )}
      </div>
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
