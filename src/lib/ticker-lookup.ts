"use client";

import { useEffect, useState } from "react";
import { catalog } from "@/lib/catalog";
import { nameOf } from "@/lib/books";

export type Hit = { symbol: string; name: string };

/** Every stock the app knows, plus the main funds, for instant matches. */
export const known: Hit[] = [
  ...new Map(
    [
      ...["SPY", "QQQ", "VTI"].map((symbol) => ({ symbol, name: nameOf(symbol) })),
      ...catalog.map((c) => ({ symbol: c.symbol, name: c.name })),
    ].map((h) => [h.symbol, h]),
  ).values(),
];
const knownSet = new Set(known.map((k) => k.symbol));

/** Known stocks matching a typed ticker or name, best match first. */
export function rank(list: Hit[], term: string) {
  return list
    .filter((k) => k.symbol.startsWith(term) || k.name.toUpperCase().includes(term))
    .sort(
      (a, b) =>
        Number(b.symbol === term) - Number(a.symbol === term) ||
        Number(b.symbol.startsWith(term)) - Number(a.symbol.startsWith(term)) ||
        a.symbol.localeCompare(b.symbol),
    );
}

/**
 * Search as you type: known stocks right away, then any other US stock or fund
 * from the server's lookup. Returns the hits for `term` (already uppercased).
 */
export function useTickerSearch(term: string, limit = 8): { hits: Hit[]; done: boolean } {
  const [remote, setRemote] = useState<{ q: string; hits: Hit[] }>({ q: "", hits: [] });
  useEffect(() => {
    if (!term) return;
    const ctl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: ctl.signal })
        .then((r) => (r.ok ? r.json() : { results: [] }))
        .then((d: { results?: Hit[] }) => {
          for (const h of d.results ?? []) checked.set(h.symbol, "real");
          setRemote({ q: term, hits: d.results ?? [] });
        })
        .catch(() => {});
    }, 200);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [term]);
  if (!term) return { hits: [], done: true };
  const local = rank(known, term);
  const seen = new Set(local.map((h) => h.symbol));
  const extra = remote.q === term ? remote.hits.filter((h) => !seen.has(h.symbol)) : [];
  return { hits: [...local, ...extra].slice(0, limit), done: remote.q === term };
}

/** real: a listed US stock or fund. fake: no such ticker. unsure: lookup failed. */
export type TickerStatus = "real" | "fake" | "checking" | "unsure";
const checked = new Map<string, TickerStatus>();

async function check(symbol: string): Promise<TickerStatus> {
  try {
    const r = await fetch(`/api/search?q=${encodeURIComponent(symbol)}`);
    if (!r.ok) return "unsure";
    const d = (await r.json()) as { results?: Hit[] };
    return d.results?.some((h) => h.symbol === symbol) ? "real" : "fake";
  } catch {
    return "unsure";
  }
}

/** Whether each ticker is real. Known stocks pass at once; others are looked up once. */
export function useTickerStatus(symbols: string[]): Record<string, TickerStatus> {
  const [, bump] = useState(0);
  const key = symbols.join(",");
  useEffect(() => {
    let live = true;
    const todo = key.split(",").filter((s) => s && !knownSet.has(s) && !checked.has(s));
    if (!todo.length) return;
    // Wait for the typing to pause, so "$A", "$AB"... aren't each looked up.
    const t = setTimeout(() => {
      for (const s of todo) {
        if (checked.has(s)) continue;
        checked.set(s, "checking");
        void check(s).then((st) => {
          // A failed lookup can be tried again later.
          if (st === "unsure") checked.delete(s);
          else checked.set(s, st);
          if (live) bump((n) => n + 1);
        });
      }
      if (live) bump((n) => n + 1);
    }, 400);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [key]);
  return Object.fromEntries(
    symbols.map((s) => [s, knownSet.has(s) ? "real" : (checked.get(s) ?? "checking")]),
  );
}
