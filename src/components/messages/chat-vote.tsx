"use client";

import { Check, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { toggleVote, useLocalData } from "@/lib/local-store";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export type VoteCardProposal = {
  id: string;
  action: "Buy" | "Sell";
  symbol: string;
  shares: number;
  price: number;
  proposer: string;
  note?: string;
  /** Votes from other members; yours is added from saved data. */
  yes: number;
  no: number;
  needed: number;
  closesIn?: string;
  club?: string;
};

/**
 * A proposal with Yes / No voting. Used in club chats, on club pages and in
 * Proposals. Your vote is saved on this device until real voting exists.
 */
export function ChatVote({ p, members, showClub = false }: { p: VoteCardProposal; members: number; showClub?: boolean }) {
  const mine = useLocalData().votes[p.id] ?? null;
  const yes = p.yes + (mine === "yes" ? 1 : 0);
  const no = p.no + (mine === "no" ? 1 : 0);
  const left = Math.max(0, members - yes - no);
  const passed = yes >= p.needed;
  const failed = !passed && no > members - p.needed;

  return (
    <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-4 text-left shadow-sm">
      <p className="text-xs font-semibold tracking-wide text-muted uppercase">
        {showClub && p.club ? `${p.club} · ` : "Proposal · "}
        {passed ? "Passed" : failed ? "Rejected" : (p.closesIn ?? "Open")}
      </p>
      <p className="mt-1.5 text-base font-semibold">
        {p.action} {p.shares} {p.symbol}
      </p>
      <p className="tabular text-sm text-muted">
        About {usd.format(p.shares * p.price)} · by {p.proposer}
      </p>
      {p.note && <p className="mt-2 text-sm">&ldquo;{p.note}&rdquo;</p>}
      <div className="mt-3 flex h-1.5 overflow-hidden rounded-full bg-surface-raised">
        <span className="bg-gain transition-all" style={{ width: `${(yes / members) * 100}%` }} />
        <span className="bg-loss transition-all" style={{ width: `${(no / members) * 100}%` }} />
      </div>
      <p className="tabular mt-2 text-xs text-muted">
        {yes} yes · {no} no · {left} to vote · {p.needed} needed
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {(["no", "yes"] as const).map((choice) => (
          <button
            key={choice}
            type="button"
            aria-pressed={mine === choice}
            onClick={() => toggleVote(p.id, choice)}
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
      <p className={cn("mt-2 text-xs", passed ? "font-semibold text-gain" : failed ? "font-semibold text-loss" : "text-subtle")}>
        {passed
          ? "Passed. It will trade once live prices are connected."
          : failed
            ? "Not enough yes votes left to pass"
            : mine
              ? `You voted ${mine}. Tap again to undo.`
              : "Your vote is saved on this device"}
      </p>
    </div>
  );
}
