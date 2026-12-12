"use client";

import { ArrowLeftRight, Check, ChevronDown, Settings2, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { useEffect, useState } from "react";
import { applyClubSetting } from "@/lib/settings-store";
import { castVote, useLocalData } from "@/lib/local-store";
import { othersVotes, useNow } from "@/lib/vote-sim";
import { minStakeToVote, useBooks } from "@/lib/books";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

/** A proposed change to one club setting. Applied when the vote passes. */
export type SettingChange = {
  club: string;
  settingId: string;
  label: string;
  from: string;
  to: string;
  value: string;
  custom?: string;
};

export type VoteCardProposal = {
  id: string;
  action?: "Buy" | "Sell";
  symbol?: string;
  shares?: number;
  price?: number;
  change?: SettingChange;
  proposer: string;
  note?: string;
  /** Votes from other members; yours is added from saved data. */
  yes: number;
  no: number;
  needed: number;
  closesIn?: string;
  club?: string;
  /** When you posted it (your proposals): other members then vote on their own. */
  at?: number;
};

/** True once a proposal has passed or can no longer pass. */
export function isDone(p: VoteCardProposal, members: number, mine?: "yes" | "no" | null, now = 0) {
  const o = othersVotes(p, members, now, mine);
  const yes = o.yes + (mine === "yes" ? 1 : 0);
  const no = o.no + (mine === "no" ? 1 : 0);
  return yes >= p.needed || no > members - p.needed;
}

/**
 * A proposal with Yes / No voting. Used in club chats, on club pages and in
 * Proposals. Your vote is saved on this device until real voting exists.
 */
export function ChatVote({
  p,
  members,
  showClub = false,
  slug,
}: {
  p: VoteCardProposal;
  members: number;
  showClub?: boolean;
  /** The club's slug: when given, members under the club's ownership minimum can't vote. */
  slug?: string;
}) {
  const book = useBooks().get(slug ?? "");
  const minStake = slug && book ? minStakeToVote(slug, members) : 0;
  const myStake = book?.share ?? 1;
  const blocked = myStake < minStake;
  const mine = useLocalData().votes[p.id] ?? null;
  const [pick, setPick] = useState<"yes" | "no" | null>(null);
  const [changing, setChanging] = useState(false);
  const now = useNow();
  const others = othersVotes(p, members, now, mine);
  const yes = others.yes + (mine === "yes" ? 1 : 0);
  const no = others.no + (mine === "no" ? 1 : 0);
  const left = Math.max(0, members - yes - no);
  const passed = yes >= p.needed;
  const failed = !passed && no > members - p.needed;
  const change = p.change;

  // A settings change takes effect as soon as its vote passes.
  useEffect(() => {
    if (passed && change) applyClubSetting(change.club, change.settingId, change.value, change.custom);
  }, [passed, change]);

  const [open, setOpen] = useState(false);
  const status = passed ? "Passed" : failed ? "Rejected" : (p.closesIn ?? "Open");
  const voting = !passed && !failed;
  const pill = (choice: "yes" | "no") =>
    choice === "yes" ? "bg-gain text-white dark:text-black" : "bg-loss text-white dark:text-black";

  return (
    <div className="w-full max-w-md rounded-2xl border border-border bg-surface px-4 py-3 text-left shadow-sm">
      <div className="flex items-center gap-1.5 text-xs font-medium text-muted">
        {change ? <Settings2 className="size-3.5" /> : <ArrowLeftRight className="size-3.5" />}
        <span className="truncate">
          {change ? "Setting" : "Trade"}
          {showClub && p.club ? ` · ${p.club}` : ""}
        </span>
        <span
          className={cn(
            "ml-auto shrink-0 font-semibold",
            passed ? "text-gain" : failed ? "text-loss" : "text-muted",
          )}
        >
          {status}
        </span>
      </div>

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="mt-1 flex w-full items-center gap-2 text-left"
      >
        <p className="min-w-0 flex-1 text-base leading-snug font-semibold">
          {change ? (
            <>
              {change.label}: <span className="font-normal text-muted">{change.from}</span> → {change.to}
            </>
          ) : (
            `${p.action} ${p.shares} ${p.symbol}`
          )}
        </p>
        <ChevronDown className={cn("size-4 shrink-0 text-subtle transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <div className="mt-1 space-y-0.5 text-sm text-muted">
          <p className="tabular">
            By {p.proposer}
            {!change && ` · about ${usd.format((p.shares ?? 0) * (p.price ?? 0))}`}
          </p>
          {p.note && <p className="text-foreground">&ldquo;{p.note}&rdquo;</p>}
          <p className="tabular text-xs">
            {yes} yes · {no} no · {left} left to vote · {p.needed} needed to pass
          </p>
        </div>
      )}

      <div className="mt-2.5 flex items-center gap-2.5">
        <div className="flex h-1.5 flex-1 overflow-hidden rounded-full bg-surface-raised">
          <span className="bg-gain transition-all" style={{ width: `${(yes / members) * 100}%` }} />
          <span className="bg-loss transition-all" style={{ width: `${(no / members) * 100}%` }} />
        </div>
        <span className="tabular shrink-0 text-xs text-muted">
          {yes}/{p.needed} yes
        </span>
      </div>

      {pick ? (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setPick(null);
              setChanging(false);
            }}
            className="rounded-full border border-border py-2 text-sm font-semibold hover:bg-surface-raised"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              castVote(p.id, pick);
              setPick(null);
              setChanging(false);
            }}
            className={cn("rounded-full py-2 text-sm font-semibold", pill(pick))}
          >
            Confirm {pick}
          </button>
        </div>
      ) : mine && !changing ? (
        <div className="mt-2.5 flex items-center justify-between text-sm">
          <span className={cn("inline-flex items-center gap-1 font-semibold", mine === "yes" ? "text-gain" : "text-loss")}>
            {mine === "yes" ? <Check className="size-4" /> : <X className="size-4" />}
            You voted {mine}
          </span>
          {voting && (
            <button type="button" onClick={() => setChanging(true)} className="font-semibold text-muted hover:text-foreground">
              Change
            </button>
          )}
        </div>
      ) : voting && blocked ? (
        <p className="mt-2.5 text-sm text-muted">
          Own {(minStake * 100).toFixed(1)}% to vote. You own {(myStake * 100).toFixed(1)}%.
        </p>
      ) : voting ? (
        <div className="mt-3 grid grid-cols-2 gap-2">
          {(["no", "yes"] as const).map((choice) => (
            <button
              key={choice}
              type="button"
              onClick={() => (choice === mine ? setChanging(false) : setPick(choice))}
              className={cn(
                "inline-flex items-center justify-center gap-1.5 rounded-full border py-2 text-sm font-semibold transition-colors",
                choice === mine ? "border-foreground" : "border-border hover:bg-surface-raised",
              )}
            >
              {choice === "yes" ? <Check className="size-4" /> : <X className="size-4" />}
              {choice === "yes" ? "Yes" : "No"}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
