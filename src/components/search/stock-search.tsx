"use client";

import { StockLogo } from "@/components/stocks/stock-logo";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Users, X } from "lucide-react";
import { StockPeek } from "@/components/stocks/stock-peek";
import { TradeSheet } from "@/components/stocks/stock-actions";
import { saveDraft } from "@/components/proposals/proposal-form";
import { nameOf, priceOf, useBooks } from "@/lib/books";

type Hit = { symbol: string; name: string; sector?: string };

/**
 * Search by ticker or company name. Stocks the app knows match instantly;
 * other US stocks and funds come from the server's lookup when it's available.
 * Tapping a result pops up its price, chart and key numbers, with Buy (and
 * Propose to a club) right there; the full stock page is one tap further.
 */
export function StockSearch({ known }: { known: Hit[] }) {
  const [q, setQ] = useState("");
  const [peek, setPeek] = useState<string | null>(null);
  const [buying, setBuying] = useState<string | null>(null);
  const books = useBooks();
  const router = useRouter();
  const [remote, setRemote] = useState<{ q: string; hits: Hit[] }>({ q: "", hits: [] });
  const term = q.trim().toUpperCase();

  useEffect(() => {
    if (!term) return;
    const ctl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: ctl.signal })
        .then((r) => (r.ok ? r.json() : { results: [] }))
        .then((d: { results?: Hit[] }) => setRemote({ q: term, hits: d.results ?? [] }))
        .catch(() => {});
    }, 250);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [term]);

  const local = term
    ? known
        .filter((k) => k.symbol.startsWith(term) || k.name.toUpperCase().includes(term))
        .sort((a, b) => Number(b.symbol === term) - Number(a.symbol === term) || Number(b.symbol.startsWith(term)) - Number(a.symbol.startsWith(term)))
    : [];
  const seen = new Set(local.map((h) => h.symbol));
  const extra = remote.q === term ? remote.hits.filter((h) => !seen.has(h.symbol)) : [];
  const hits = [...local, ...extra].slice(0, 12);

  return (
    <div>
      {peek && (
        <StockPeek symbol={peek} onClose={() => setPeek(null)}>
          <button
            type="button"
            onClick={() => {
              setBuying(peek);
              setPeek(null);
            }}
            className="w-full rounded-full bg-gain py-3 text-sm font-semibold text-white transition hover:brightness-110 dark:text-black"
          >
            Buy {peek}
          </button>
          {books.clubs.length > 0 && (
            <button
              type="button"
              onClick={() => {
                saveDraft({ symbol: peek, action: "Buy" });
                router.push("/proposals/new");
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-full border border-border py-2.5 text-sm font-semibold hover:bg-surface-raised"
            >
              <Users className="size-4" /> Propose to a club
            </button>
          )}
        </StockPeek>
      )}
      {buying && (
        <TradeSheet
          side="Buy"
          symbol={buying}
          name={nameOf(buying)}
          price={priceOf(buying)}
          owned={books.me.holdings.find((h) => h.symbol === buying)?.shares ?? 0}
          cash={books.me.cash}
          onClose={() => setBuying(null)}
        />
      )}
      <label className="flex h-12 items-center gap-2.5 rounded-full border border-border-strong bg-surface px-4 focus-within:border-foreground">
        <Search className="size-5 shrink-0 text-muted" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search a ticker or company"
          aria-label="Search a ticker or company"
          autoComplete="off"
          spellCheck={false}
          className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-subtle"
        />
        {q && (
          <button type="button" aria-label="Clear search" onClick={() => setQ("")} className="text-muted hover:text-foreground">
            <X className="size-4" />
          </button>
        )}
      </label>
      {term && (
        <ul className="mt-3 divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
          {hits.length ? (
            hits.map((h) => (
              <li key={h.symbol}>
                <button type="button" onClick={() => setPeek(h.symbol)} className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-surface-raised/60">
                  <StockLogo symbol={h.symbol} className="size-8" />
                  <span className="w-14 shrink-0 text-sm font-bold">{h.symbol}</span>
                  <span className="min-w-0 flex-1 truncate text-sm text-muted">{h.name}</span>
                  {h.sector && <span className="shrink-0 text-xs text-subtle">{h.sector}</span>}
                </button>
              </li>
            ))
          ) : (
            <li className="px-5 py-4 text-sm text-muted">No matches for &ldquo;{q.trim()}&rdquo;.</li>
          )}
        </ul>
      )}
    </div>
  );
}
