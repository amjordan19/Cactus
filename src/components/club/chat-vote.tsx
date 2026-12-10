"use client";

import { useState } from "react";
import { Check, X } from "lucide-react";
import { cn } from "@/lib/cn";
import type { Proposal } from "@/lib/sample-portfolio";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

/**
 * A proposal posted into club chat. Members vote right here.
 * Sample only: the vote lives in this page until real voting exists.
 * The data-v hooks let the static mockup reproduce the same behavior.
 */
export function ChatVote({ p, members }: { p: Proposal; members: number }) {
  const [mine, setMine] = useState<"yes" | "no" | null>(null);
  const yes = p.yes + (mine === "yes" ? 1 : 0);
  const no = p.no + (mine === "no" ? 1 : 0);
  const left = members - yes - no;
  const passed = yes >= p.needed;

  return (
    <div
      data-vote
      data-yes={p.yes}
      data-no={p.no}
      data-total={members}
      data-needed={p.needed}
      className="w-full max-w-md rounded-2xl border border-border bg-surface p-4 shadow-sm"
    >
      <p className="text-xs font-semibold tracking-wide text-muted uppercase">Proposal · {p.closesIn}</p>
      <p className="mt-1.5 text-base font-semibold">
        {p.action} {p.shares} {p.symbol}
      </p>
      <p className="tabular text-sm text-muted">
        About {usd.format(p.shares * p.price)} · by {p.proposer}
      </p>
      <div className="mt-3 flex h-1.5 overflow-hidden rounded-full bg-surface-raised">
        <span data-v="bar-yes" className="bg-gain transition-all" style={{ width: `${(yes / members) * 100}%` }} />
        <span data-v="bar-no" className="bg-loss transition-all" style={{ width: `${(no / members) * 100}%` }} />
      </div>
      <p data-v="tally" className="tabular mt-2 text-xs text-muted">
        {yes} yes · {no} no · {left} to vote · {p.needed} needed
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {(["no", "yes"] as const).map((choice) => (
          <button
            key={choice}
            type="button"
            data-vote-choice={choice}
            aria-pressed={mine === choice}
            onClick={() => setMine(mine === choice ? null : choice)}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 rounded-full border px-3 py-2 text-sm font-semibold transition-colors",
              "border-border text-foreground hover:bg-surface-raised",
              choice === "yes" && "aria-pressed:border-gain aria-pressed:bg-gain aria-pressed:text-white dark:aria-pressed:text-black",
              choice === "no" && "aria-pressed:border-loss aria-pressed:bg-loss aria-pressed:text-white dark:aria-pressed:text-black",
            )}
          >
            {choice === "yes" ? <Check className="size-4" /> : <X className="size-4" />}
            {choice === "yes" ? "Yes" : "No"}
          </button>
        ))}
      </div>
      <p data-v="status" className={cn("mt-2 text-xs", passed ? "font-semibold text-gain" : "text-subtle")}>
        {passed ? "Enough yes votes to pass" : mine ? `You voted ${mine}. Tap again to undo.` : "Sample vote, not saved"}
      </p>
    </div>
  );
}
