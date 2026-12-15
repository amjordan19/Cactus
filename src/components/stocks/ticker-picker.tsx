"use client";

import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { StockLogo } from "@/components/stocks/stock-logo";
import { StockPeek } from "@/components/stocks/stock-peek";
import { cn } from "@/lib/cn";
import { catalog } from "@/lib/catalog";
import { nameOf, priceOf } from "@/lib/books";

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});
type Hit = { symbol: string; name: string };

/** Every stock the app knows, plus the main funds, for instant matches. */
const known: Hit[] = [
  ...new Map(
    [
      ...["SPY", "QQQ", "VTI"].map((symbol) => ({
        symbol,
        name: nameOf(symbol),
      })),
      ...catalog.map((c) => ({ symbol: c.symbol, name: c.name })),
    ].map((h) => [h.symbol, h]),
  ).values(),
];

function rank(list: Hit[], term: string) {
  return list
    .filter(
      (k) => k.symbol.startsWith(term) || k.name.toUpperCase().includes(term),
    )
    .sort(
      (a, b) =>
        Number(b.symbol === term) - Number(a.symbol === term) ||
        Number(b.symbol.startsWith(term)) - Number(a.symbol.startsWith(term)) ||
        a.symbol.localeCompare(b.symbol),
    );
}

/**
 * Pick a stock by typing its ticker or company name; there are far too many
 * to scroll through. Known stocks match instantly; in the app, any other US
 * stock comes from the server's lookup. `only` limits the search to a set of
 * tickers (selling: what the club owns), and those show before you type.
 */
export function TickerPicker({
  value,
  onPick,
  only,
  note,
  pickLabel = "Choose",
}: {
  value: string;
  onPick: (symbol: string) => void;
  only?: string[];
  note?: (symbol: string) => string | undefined;
  pickLabel?: string;
}) {
  const [q, setQ] = useState("");
  const [peek, setPeek] = useState<string | null>(null);
  const [open, setOpen] = useState(!value);
  const [remote, setRemote] = useState<{ q: string; hits: Hit[] }>({
    q: "",
    hits: [],
  });
  const input = useRef<HTMLInputElement>(null);
  const term = q.trim().toUpperCase();

  useEffect(() => {
    if (!term || only) return;
    const ctl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: ctl.signal })
        .then((r) => (r.ok ? r.json() : { results: [] }))
        .then((d: { results?: Hit[] }) =>
          setRemote({ q: term, hits: d.results ?? [] }),
        )
        .catch(() => {});
    }, 250);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [term, only]);

  const pool = only
    ? only.map((symbol) => ({ symbol, name: nameOf(symbol) }))
    : known;
  const local = term ? rank(pool, term) : only ? pool : [];
  const seen = new Set(local.map((h) => h.symbol));
  const extra =
    !only && remote.q === term
      ? remote.hits.filter((h) => !seen.has(h.symbol))
      : [];
  const hits = [...local, ...extra].slice(0, 8);

  const sheet = peek && (
    <StockPeek symbol={peek} onClose={() => setPeek(null)}>
      <button
        type="button"
        onClick={() => {
          onPick(peek);
          setPeek(null);
          setOpen(false);
        }}
        className="w-full rounded-full bg-navy py-3 text-sm font-semibold text-white dark:bg-foreground dark:text-black"
      >
        {pickLabel} {peek}
      </button>
    </StockPeek>
  );

  if (value && !open) {
    return (
      <div className="mt-1.5 flex items-center gap-3 rounded-xl border border-border bg-surface px-3.5 py-2.5">
        {sheet}
        <button
          type="button"
          onClick={() => setPeek(value)}
          aria-label={`Look at ${value}`}
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
        >
          <StockLogo symbol={value} className="size-9" />
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] leading-tight font-semibold">
              {value}
            </span>
            <span className="block truncate text-xs text-muted">
              {nameOf(value)}
              {note?.(value) ? ` · ${note(value)}` : ""}
            </span>
          </span>
          <span className="tabular text-sm font-medium">
            {usd.format(priceOf(value))}
          </span>
        </button>
        <button
          type="button"
          onClick={() => {
            setQ("");
            setOpen(true);
            requestAnimationFrame(() => input.current?.focus());
          }}
          className="rounded-full border border-border px-3 py-1 text-xs font-semibold text-muted hover:border-border-strong hover:text-foreground"
        >
          Change
        </button>
      </div>
    );
  }

  return (
    <div className="mt-1.5">
      {sheet}
      <div className="flex h-12 items-center gap-2.5 rounded-xl border border-border-strong bg-surface px-3.5 focus-within:border-foreground">
        <Search className="size-[18px] shrink-0 text-muted" />
        <input
          ref={input}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (hits[0]) setPeek(hits[0].symbol);
            }
            if (e.key === "Escape" && value) setOpen(false);
          }}
          placeholder={
            only ? "Search what the club owns" : "Type a ticker or company"
          }
          aria-label="Search a ticker or company"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          className="h-full min-w-0 flex-1 bg-transparent text-[15px] font-normal outline-none placeholder:text-subtle"
        />
        {(q || value) && (
          <button
            type="button"
            aria-label={q ? "Clear search" : "Keep current stock"}
            onClick={() => (q ? setQ("") : setOpen(false))}
            className="text-muted hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        )}
      </div>
      {(term || only) && (
        <ul className="mt-2 divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
          {hits.length ? (
            hits.map((h) => (
              <li key={h.symbol}>
                <button
                  type="button"
                  onClick={() => setPeek(h.symbol)}
                  className={cn(
                    "flex w-full items-center gap-3 px-3.5 py-2.5 text-left hover:bg-surface-raised/60",
                    h.symbol === value && "bg-surface-raised/60",
                  )}
                >
                  <StockLogo symbol={h.symbol} className="size-8" />
                  <span className="w-14 shrink-0 text-sm font-bold">
                    {h.symbol}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm font-normal text-muted">
                    {h.name}
                    {note?.(h.symbol) ? ` · ${note(h.symbol)}` : ""}
                  </span>
                  <span className="tabular shrink-0 text-sm font-medium">
                    {usd.format(priceOf(h.symbol))}
                  </span>
                </button>
              </li>
            ))
          ) : (
            <li className="px-3.5 py-3 text-sm font-normal text-muted">
              {term ? (
                <>No matches for &ldquo;{q.trim()}&rdquo;.</>
              ) : (
                "Nothing to show."
              )}
            </li>
          )}
        </ul>
      )}
      {!term && !only && (
        <p className="mt-2 text-xs font-normal text-subtle">
          Search by ticker, like AAPL, or by name, like Apple.
        </p>
      )}
    </div>
  );
}
