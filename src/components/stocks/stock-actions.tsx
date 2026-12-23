"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Minus, Plus, Star, Users } from "lucide-react";
import { cn } from "@/lib/cn";
import { useBooks } from "@/lib/books";
import { placeTrade, toggleWatch, useLocalData } from "@/lib/local-store";
import { useLivePrices } from "@/lib/live-prices";
import { liveQuotes } from "@/lib/sample-market";
import { saveDraft } from "@/components/proposals/proposal-form";
import { Sheet } from "@/components/club/club-view";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

/** Star to add or remove the stock from your watchlist. */
export function WatchStar({ symbol, name }: { symbol: string; name: string }) {
  const saved = useLocalData().watchlist;
  const list = saved ?? [];
  const on = list.some((w) => w.symbol === symbol);
  return (
    <button
      type="button"
      onClick={() => toggleWatch({ symbol, name }, list)}
      aria-pressed={on}
      aria-label={on ? "Remove from watchlist" : "Add to watchlist"}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors",
        on ? "border-transparent bg-[#f5b84a]/15 text-[#b7791f] dark:text-[#f5b84a]" : "border-border hover:bg-surface-raised",
      )}
    >
      <Star className={cn("size-4", on && "fill-current")} />
      {on ? "Watching" : "Watch"}
    </button>
  );
}

/**
 * Your position in this stock and Buy / Sell for your own account (filled
 * right away at the last price), plus proposing it to a club.
 */
export function TradeBar({ symbol, name, price: pagePrice }: { symbol: string; name: string; price: number }) {
  // Kept current while the page is open, so Buy and Sell use the latest price.
  useLivePrices([symbol]);
  const books = useBooks();
  const price = liveQuotes[symbol]?.price ?? pagePrice;
  const router = useRouter();
  const [side, setSide] = useState<"Buy" | "Sell" | null>(null);
  const owned = books.me.holdings.find((h) => h.symbol === symbol)?.shares ?? 0;
  const clubsOwning = books.clubs.filter((c) => c.holdings.some((h) => h.symbol === symbol));

  return (
    <section className="rounded-card border border-border bg-surface p-4 sm:p-5">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm text-muted">Your position</p>
        <p className="tabular text-sm font-semibold">
          {owned ? `${owned} ${owned === 1 ? "share" : "shares"} · ${usd.format(owned * price)}` : "None yet"}
        </p>
      </div>
      {clubsOwning.length > 0 && (
        <p className="mt-1 text-xs text-muted">Also in {clubsOwning.map((c) => c.name).join(", ")}</p>
      )}
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setSide("Buy")}
          className="rounded-full bg-gain py-3 text-sm font-semibold text-white transition hover:brightness-110 dark:text-black"
        >
          Buy
        </button>
        <button
          type="button"
          onClick={() => setSide("Sell")}
          disabled={!owned}
          className="rounded-full bg-loss py-3 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-35 dark:text-black"
        >
          Sell
        </button>
      </div>
      <button
        type="button"
        onClick={() => {
          if (!books.clubs.length) return router.push("/clubs");
          saveDraft({ symbol, action: "Buy" });
          router.push("/proposals/new");
        }}
        className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-full border border-border py-2.5 text-sm font-semibold hover:bg-surface-raised"
      >
        <Users className="size-4" /> Propose to a club
      </button>
      {side && (
        <TradeSheet
          side={side}
          symbol={symbol}
          name={name}
          price={price}
          owned={owned}
          cash={books.me.cash}
          onClose={() => setSide(null)}
        />
      )}
    </section>
  );
}

export function TradeSheet({
  side,
  symbol,
  name,
  price,
  owned,
  cash,
  onClose,
}: {
  side: "Buy" | "Sell";
  symbol: string;
  name: string;
  price: number;
  owned: number;
  cash: number;
  onClose: () => void;
}) {
  // Shares that came from a club can be fractions, so a sale can be too.
  const parts = side === "Sell" && !Number.isInteger(owned);
  const [shares, setShares] = useState(side === "Sell" && owned < 1 ? String(owned) : "1");
  const [step, setStep] = useState<"edit" | "review" | "done">("edit");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [filled, setFilled] = useState(price);
  const max = side === "Buy" ? Math.floor(cash / price) : owned;
  const typed = Math.max(0, Number(shares) || 0);
  const n = parts ? Math.round(typed * 1e6) / 1e6 : Math.floor(typed);
  const total = n * price;
  const ok = n > 0 && n <= max;
  const buy = side === "Buy";

  if (step === "done")
    return (
      <Sheet title={buy ? "Order filled" : "Sold"} onClose={onClose}>
        <div className="flex flex-col items-center py-4 text-center">
          <CheckCircle2 className="size-12 text-gain" />
          <p className="mt-3 text-lg font-semibold">
            {buy ? "Bought" : "Sold"} {n} {symbol}
          </p>
          <p className="tabular text-sm text-muted">
            {n} × {usd.format(filled)} = {usd.format(n * filled)}
          </p>
          <div className="mt-6 grid w-full grid-cols-2 gap-2">
            <button type="button" onClick={onClose} className="rounded-full border border-border py-2.5 text-sm font-semibold hover:bg-surface-raised">
              Done
            </button>
            <Link href="/individual" className="rounded-full bg-accent py-2.5 text-center text-sm font-semibold text-accent-foreground">
              See Home
            </Link>
          </div>
        </div>
      </Sheet>
    );

  return (
    <Sheet title={`${side} ${symbol}`} onClose={onClose}>
      <p className="-mt-2 mb-4 truncate text-sm text-muted">{name}</p>
      {step === "edit" ? (
        <>
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium">Shares</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="One less"
                onClick={() => setShares(String(Math.max(Math.min(1, max), +(n - 1).toFixed(6))))}
                className="flex size-9 items-center justify-center rounded-full bg-surface-raised hover:bg-surface-hover"
              >
                <Minus className="size-4" />
              </button>
              <input
                type="text"
                inputMode={parts ? "decimal" : "numeric"}
                pattern={parts ? "[0-9.]*" : "[0-9]*"}
                placeholder="0"
                value={shares}
                onChange={(e) => setShares(e.target.value.replace(parts ? /[^0-9.]/g : /[^0-9]/g, ""))}
                onFocus={(e) => e.currentTarget.select()}
                aria-label="Shares"
                className={cn(
                  "tabular h-12 w-28 rounded-xl border bg-surface text-center text-lg font-semibold outline-none focus:border-accent",
                  n > max ? "border-loss" : "border-border",
                )}
              />
              <button
                type="button"
                aria-label="One more"
                onClick={() => setShares(String(+(n + 1).toFixed(6)))}
                className="flex size-9 items-center justify-center rounded-full bg-surface-raised hover:bg-surface-hover"
              >
                <Plus className="size-4" />
              </button>
            </div>
          </div>
          <dl className="mt-5 space-y-2 rounded-xl bg-surface-raised/60 px-4 py-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Market price</dt>
              <dd className="tabular">{usd.format(price)}</dd>
            </div>
            <div className="flex justify-between font-semibold">
              <dt>{buy ? "Estimated cost" : "Estimated credit"}</dt>
              <dd className="tabular">{usd.format(total)}</dd>
            </div>
            <div className="flex justify-between gap-3 text-xs text-muted">
              <dt>{buy ? `Buying power ${usd.format(cash)}` : `You own ${owned}`}</dt>
              <dd>
                <button type="button" onClick={() => setShares(String(max))} className="font-semibold hover:text-foreground">
                  Max {max}
                </button>
              </dd>
            </div>
          </dl>
          {buy && cash < price && (
            <p className="mt-2 text-xs text-muted">
              Not enough buying power.{" "}
              <Link href="/individual" className="font-semibold text-foreground underline">
                Redeem your code on Home
              </Link>
            </p>
          )}
          {n > max && cash >= price && (
            <p className="mt-2 text-xs font-semibold text-loss">
              {buy ? `Your buying power covers ${max} ${max === 1 ? "share" : "shares"}.` : `You own ${owned} ${owned === 1 ? "share" : "shares"}.`}
            </p>
          )}
          <button
            type="button"
            disabled={!ok}
            onClick={() => setStep("review")}
            className={cn(
              "mt-5 w-full rounded-full py-3 text-sm font-semibold text-white transition disabled:opacity-40 dark:text-black",
              buy ? "bg-gain" : "bg-loss",
            )}
          >
            Review order
          </button>
        </>
      ) : (
        <>
          <dl className="space-y-2 text-sm">
            {[
              ["Order", `${side} ${n} ${symbol} at market`],
              ["Price", usd.format(price)],
              [buy ? "Cost" : "Credit", usd.format(total)],
              [buy ? "Buying power after" : "Shares left", buy ? usd.format(cash - total) : String(+(owned - n).toFixed(6))],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4">
                <dt className="text-muted">{k}</dt>
                <dd className="tabular text-right font-medium">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs text-subtle">Fills at the latest price. Paper money only.</p>
          {error && <p className="mt-2 text-sm font-semibold text-loss">{error}</p>}
          <div className="mt-5 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setStep("edit")} className="rounded-full border border-border py-3 text-sm font-semibold hover:bg-surface-raised">
              Edit
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                setError("");
                const r = await placeTrade({ symbol, name, shares: buy ? n : -n, price });
                setBusy(false);
                if (r.error) return setError(r.error);
                setFilled(r.price ?? price);
                setStep("done");
              }}
              className={cn("rounded-full py-3 text-sm font-semibold text-white disabled:opacity-60 dark:text-black", buy ? "bg-gain" : "bg-loss")}
            >
              {busy ? "Placing…" : `${side} now`}
            </button>
          </div>
        </>
      )}
    </Sheet>
  );
}
