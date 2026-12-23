"use client";

import { JoinRequests } from "@/components/club/club-forms";
import { useState, useSyncExternalStore } from "react";
import { server } from "@/lib/social-server";
import Link from "next/link";
import { Plus, Search, Ticket, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { useBooks } from "@/lib/books";
import { toggleWatch, useLocalData } from "@/lib/local-store";
import { boardRow } from "@/lib/market-board";
import { useLivePrices, usePriceVersion } from "@/lib/live-prices";
import { HoldingsList } from "./holdings-list";
import { ActivityList, SectionTitle, Watchlist } from "./sections";
import { ClubCard, ClubTile } from "./club-cards";

/** "What you own" for your account, "Club portfolio" for a club, including trades made here. */
export function BookHoldings({ book }: { book: string }) {
  const b = useBooks().get(book);
  if (!b) return null;
  if (!b.holdings.length)
    return (
      <section>
        <SectionTitle>{book === "me" ? "What you own" : "Club portfolio"}</SectionTitle>
        <div className="rounded-card border border-dashed border-border px-5 py-8 text-center text-sm text-muted">
          {book === "me" ? (b.cash > 0 ? "Nothing yet. " : "Redeem your code to get $10,000. ") : "No stocks yet. "}
          <Link href="/search" className="font-semibold text-foreground underline">
            Find stocks
          </Link>
        </div>
      </section>
    );
  return <HoldingsList holdings={b.holdings} title={book === "me" ? "What you own" : "Club portfolio"} />;
}

export function BookActivity({ book, title }: { book: string; title?: string }) {
  const b = useBooks().get(book);
  if (!b) return null;
  if (!b.activity.length)
    return (
      <section>
        <SectionTitle>{title ?? "Recent activity"}</SectionTitle>
        <p className="rounded-card border border-dashed border-border px-5 py-6 text-center text-sm text-muted">No activity yet.</p>
      </section>
    );
  return <ActivityList items={b.activity.slice(0, 8)} title={title} />;
}

/** Your clubs as small tiles on Home. */
export function ClubTiles() {
  const { clubs } = useBooks();
  return (
    <div className="-mx-6 flex snap-x scroll-px-6 gap-3 overflow-x-auto px-6 pb-1 sm:mx-0 sm:grid sm:grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] sm:overflow-visible sm:px-0">
      {clubs.map((c) => (
        <ClubTile key={c.slug} club={c} />
      ))}
      <Link
        href="/clubs/new"
        className="flex w-40 shrink-0 snap-start flex-col items-center justify-center gap-1.5 rounded-card border border-dashed border-border-strong p-4 text-sm font-semibold text-muted transition-colors hover:text-foreground sm:w-auto"
      >
        <Plus className="size-5" />
        New club
      </Link>
    </div>
  );
}

/** Every club you're in, on the Clubs page. */
export function ClubList() {
  const { clubs, left } = useBooks();
  // Real accounts see only real clubs, so the sample note is for the preview.
  const sample = useSyncExternalStore(
    () => () => {},
    () => !server.live(),
    () => false,
  );
  return (
    <>
      <JoinRequests className="mb-8" />
      {clubs.length ? (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2">
          {clubs.map((c) => (
            <ClubCard key={c.slug} club={c} />
          ))}
        </div>
      ) : (
        <div className="rounded-card border border-dashed border-border px-6 py-12 text-center">
          <p className="font-semibold">You&apos;re not in any clubs</p>
          <p className="mt-1 text-sm text-muted">Start a club or join one with a code.</p>
        </div>
      )}
      {left.length > 0 && (
        <p className="mt-6 text-sm text-muted">
          You left {left.map((c) => c.name).join(", ")}.{" "}
          <Link href="/clubs/join" className="font-semibold text-foreground underline">
            Rejoin
          </Link>
        </p>
      )}
      {sample && <p className="mt-6 text-xs text-subtle">Sample clubs and data.</p>}
    </>
  );
}

/** Join and New club buttons for the Clubs page header. */
export function ClubActions() {
  const btn = "inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-medium transition";
  return (
    <>
      <Link href="/clubs/join" className={cn(btn, "bg-surface-raised ring-1 ring-border ring-inset hover:bg-surface-hover")}>
        <Ticket className="size-4" />
        Join
      </Link>
      <Link href="/clubs/new" className={cn(btn, "bg-accent text-accent-foreground hover:brightness-110")}>
        <Plus className="size-4" />
        New club
      </Link>
    </>
  );
}

/** Your watchlist. Add stocks with the star on a stock page; Edit to remove. */
export function WatchlistLive({ live }: { live?: string }) {
  usePriceVersion();
  const saved = useLocalData().watchlist;
  const [editing, setEditing] = useState(false);
  const list = saved ?? [];
  const rows = list.map((w) => boardRow(w.symbol, w.name));
  if (!rows.length)
    return (
      <section>
        <SectionTitle>Watchlist</SectionTitle>
        <div className="rounded-card border border-dashed border-border px-5 py-8 text-center text-sm text-muted">
          Tap the star on any stock to follow it here.{" "}
          <Link href="/search" className="inline-flex items-center gap-1 font-semibold text-foreground underline">
            <Search className="size-3.5" /> Search
          </Link>
        </div>
      </section>
    );
  if (editing)
    return (
      <section>
        <SectionTitle
          aside={
            <button type="button" onClick={() => setEditing(false)} className="font-semibold text-foreground hover:underline">
              Done
            </button>
          }
        >
          Watchlist
        </SectionTitle>
        <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
          {list.map((w) => (
            <li key={w.symbol} className="flex items-center gap-3 px-5 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{w.symbol}</p>
                <p className="truncate text-xs text-muted">{w.name}</p>
              </div>
              <button
                type="button"
                onClick={() => toggleWatch(w, list)}
                aria-label={`Remove ${w.symbol}`}
                className="flex size-8 items-center justify-center rounded-full bg-loss/10 text-loss hover:bg-loss/20"
              >
                <X className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      </section>
    );
  return (
    <div>
      <Watchlist items={rows} live={live} />
      <p className="mt-2 text-right">
        <button type="button" onClick={() => setEditing(true)} className="text-sm font-semibold text-muted hover:text-foreground">
          Edit watchlist
        </button>
      </p>
    </div>
  );
}

/**
 * Keeps the prices of everything you hold (yourself and your clubs) and
 * watch up to date while the app is open. Stocks sold since count too: they
 * are part of your charts' history. Renders nothing.
 */
export function LivePrices() {
  const books = useBooks();
  const watch = useLocalData().watchlist ?? [];
  useLivePrices([
    "SPY", // the market's clock, for charts of accounts that are all cash
    ...books.me.account.trades.map((t) => t.symbol),
    ...books.clubs.flatMap((c) => c.account.trades.map((t) => t.symbol)),
    ...watch.map((w) => w.symbol),
  ]);
  return null;
}
