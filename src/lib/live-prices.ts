"use client";

import { useEffect, useSyncExternalStore } from "react";
import { registerQuote, type LiveQuote } from "./sample-market";

/**
 * Keeps prices current in the browser: asks the server (/api/quotes) for the
 * tickers on screen every minute while the app is open, and re-draws anything
 * that reads prices (holdings, totals, charts, Buy and Sell).
 */
let version = 0;
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};

/** Changes whenever new prices arrive; add it to anything memoized on prices. */
export const usePriceVersion = () => useSyncExternalStore(subscribe, () => version, () => 0);

const lastAsked = new Map<string, number>();
const EVERY = 60_000;

export async function refreshQuotes(symbols: string[]) {
  const now = Date.now();
  const due = symbols.filter((s) => now - (lastAsked.get(s) ?? 0) > EVERY - 5_000);
  if (!due.length) return;
  for (const s of due) lastAsked.set(s, now);
  for (let i = 0; i < due.length; i += 30) {
    try {
      const res = await fetch(`/api/quotes?symbols=${due.slice(i, i + 30).join(",")}`);
      if (!res.ok) continue;
      const { quotes } = (await res.json()) as { quotes: Record<string, LiveQuote> };
      const got = Object.entries(quotes ?? {});
      for (const [s, q] of got) registerQuote(s, q);
      if (got.length) {
        version++;
        listeners.forEach((l) => l());
      }
    } catch {
      // Offline or no server (the mockup): keep the prices we have.
    }
  }
}

/** Keeps these tickers' prices fresh while mounted and the app is in view. */
export function useLivePrices(symbols: string[]) {
  const key = [...new Set(symbols)].sort().join(",");
  useEffect(() => {
    if (!key) return;
    const list = key.split(",");
    const tick = () => {
      if (document.visibilityState === "visible") void refreshQuotes(list);
    };
    tick();
    const id = setInterval(tick, EVERY);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [key]);
}
