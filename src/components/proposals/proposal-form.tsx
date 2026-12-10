"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/cn";
import { addProposal } from "@/lib/local-store";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
type Stock = { symbol: string; name: string; price: number };

/** New proposal: Buy or Sell, a stock, how many shares, and why. Posts to the club chat. */
export function ProposalForm({
  club,
  stocks,
  needed,
  cash,
}: {
  club: { slug: string; name: string };
  stocks: Stock[];
  needed: number;
  cash: number;
}) {
  const router = useRouter();
  const [action, setAction] = useState<"Buy" | "Sell">("Buy");
  const [symbol, setSymbol] = useState(stocks[0].symbol);
  const [shares, setShares] = useState("1");
  const [note, setNote] = useState("");
  const stock = stocks.find((s) => s.symbol === symbol)!;
  const n = Math.max(0, Math.floor(Number(shares) || 0));
  const total = n * stock.price;
  const tooMuch = action === "Buy" && total > cash;
  const ok = n > 0 && !tooMuch;

  const field = "mt-1.5 w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-[15px] outline-none focus:border-border-strong";

  return (
    <form
      className="max-w-lg space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!ok) return;
        addProposal({ club: club.slug, action, symbol, shares: n, price: stock.price, note: note.trim(), yes: 0, no: 0, needed });
        router.push(`/messages/${club.slug}`);
      }}
    >
      <div className="inline-flex rounded-full bg-surface-raised p-1">
        {(["Buy", "Sell"] as const).map((a) => (
          <button
            key={a}
            type="button"
            aria-pressed={action === a}
            onClick={() => setAction(a)}
            className={cn(
              "rounded-full px-6 py-1.5 text-sm font-semibold transition-colors",
              action === a ? (a === "Buy" ? "bg-gain text-white dark:text-black" : "bg-loss text-white dark:text-black") : "text-muted",
            )}
          >
            {a}
          </button>
        ))}
      </div>
      <label className="block text-sm font-medium">
        Stock
        <select value={symbol} onChange={(e) => setSymbol(e.target.value)} className={field}>
          {stocks.map((s) => (
            <option key={s.symbol} value={s.symbol}>
              {s.symbol} · {s.name}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm font-medium">
        Shares
        <input type="number" min={1} step={1} inputMode="numeric" value={shares} onChange={(e) => setShares(e.target.value)} className={cn(field, "tabular")} />
      </label>
      <label className="block text-sm font-medium">
        Why? <span className="font-normal text-muted">(optional)</span>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder="Tell the club why" className={field} />
      </label>
      <div className="rounded-xl bg-surface-raised/60 px-4 py-3 text-sm">
        <div className="flex justify-between">
          <span className="text-muted">Price (sample)</span>
          <span className="tabular">{usd.format(stock.price)}</span>
        </div>
        <div className="mt-1 flex justify-between font-semibold">
          <span>Estimated total</span>
          <span className="tabular">{usd.format(total)}</span>
        </div>
        <div className="mt-1 flex justify-between text-xs text-muted">
          <span>Club cash {usd.format(cash)}</span>
          <span>{needed} yes votes pass it</span>
        </div>
        {tooMuch && <p className="mt-2 text-xs font-semibold text-loss">That is more than the club has in cash.</p>}
      </div>
      <button
        type="submit"
        disabled={!ok}
        className="w-full rounded-full bg-navy py-3 text-sm font-semibold text-white transition-opacity disabled:opacity-40 dark:bg-foreground dark:text-black"
      >
        Post proposal to {club.name}
      </button>
    </form>
  );
}
