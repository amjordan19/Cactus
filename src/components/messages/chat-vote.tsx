"use client";

import { Check, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { useEffect, useState } from "react";
import { applyClubSetting } from "@/lib/settings-store";
import { castVote, useLocalData } from "@/lib/local-store";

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
};

/**
 * A proposal with Yes / No voting. Used in club chats, on club pages and in
 * Proposals. Your vote is saved on this device until real voting exists.
 */
export function ChatVote({ p, members, showClub = false }: { p: VoteCardProposal; members: number; showClub?: boolean }) {
  const mine = useLocalData().votes[p.id] ?? null;
  const [pick, setPick] = useState<"yes" | "no" | null>(null);
  const [changing, setChanging] = useState(false);
  const yes = p.yes + (mine === "yes" ? 1 : 0);
  const no = p.no + (mine === "no" ? 1 : 0);
  const left = Math.max(0, members - yes - no);
  const passed = yes >= p.needed;
  const failed = !passed && no > members - p.needed;
  const change = p.change;

  // A settings change takes effect as soon as its vote passes.
  useEffect(() => {
    if (passed && change) applyClubSetting(change.club, change.settingId, change.value, change.custom);
  }, [passed, change]);

  return (
    <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-4 text-left shadow-sm">
      <p className="text-xs font-semibold tracking-wide text-muted uppercase">
        {showClub && p.club ? `${p.club} · ` : "Proposal · "}
        {passed ? "Passed" : failed ? "Rejected" : (p.closesIn ?? "Open")}
      </p>
      {change ? (
        <>
          <p className="mt-1.5 text-base font-semibold">Change {change.label}</p>
          <p className="text-sm text-muted">
            {change.from} → <span className="font-semibold text-foreground">{change.to}</span> · by {p.proposer}
          </p>
        </>
      ) : (
        <>
          <p className="mt-1.5 text-base font-semibold">
            {p.action} {p.shares} {p.symbol}
          </p>
          <p className="tabular text-sm text-muted">
            About {usd.format((p.shares ?? 0) * (p.price ?? 0))} · by {p.proposer}
          </p>
        </>
      )}
      {p.note && <p className="mt-2 text-sm">&ldquo;{p.note}&rdquo;</p>}
      <div className="mt-3 flex h-1.5 overflow-hidden rounded-full bg-surface-raised">
        <span className="bg-gain transition-all" style={{ width: `${(yes / members) * 100}%` }} />
        <span className="bg-loss transition-all" style={{ width: `${(no / members) * 100}%` }} />
      </div>
      <p className="tabular mt-2 text-xs text-muted">
        {yes} yes · {no} no · {left} to vote · {p.needed} needed
      </p>
      {passed && mine ? (
        <p className={cn("mt-3 flex items-center justify-center gap-1.5 rounded-full py-2 text-sm font-semibold", mine === "yes" ? "bg-gain/10 text-gain" : "bg-loss/10 text-loss")}>
          {mine === "yes" ? <Check className="size-4" /> : <X className="size-4" />}
          You voted {mine}
        </p>
      ) : mine && !changing && !pick ? (
        <div className="mt-3 flex items-center gap-2">
          <p
            className={cn(
              "flex flex-1 items-center justify-center gap-1.5 rounded-full py-2 text-sm font-semibold",
              mine === "yes" ? "bg-gain/10 text-gain" : "bg-loss/10 text-loss",
            )}
          >
            {mine === "yes" ? <Check className="size-4" /> : <X className="size-4" />}
            You voted {mine}
          </p>
          <button
            type="button"
            onClick={() => setChanging(true)}
            className="shrink-0 rounded-full border border-border px-3.5 py-2 text-sm font-semibold hover:bg-surface-raised"
          >
            Change
          </button>
        </div>
      ) : pick ? (
        <div className="mt-3 rounded-xl bg-surface-raised/60 p-3">
          <p className="text-sm">
            Vote <span className={cn("font-semibold", pick === "yes" ? "text-gain" : "text-loss")}>{pick}</span> on {change ? `changing ${change.label.toLowerCase()}` : `${p.action?.toLowerCase()} ${p.shares} ${p.symbol}`}?{mine ? ` This replaces your ${mine} vote.` : ""}
          </p>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setPick(null);
                setChanging(false);
              }}
              className="rounded-full border border-border bg-surface py-2 text-sm font-semibold hover:bg-surface-raised"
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
              className={cn(
                "rounded-full py-2 text-sm font-semibold text-white dark:text-black",
                pick === "yes" ? "bg-gain" : "bg-loss",
              )}
            >
              Confirm {pick}
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-3 grid grid-cols-2 gap-2">
          {(["no", "yes"] as const).map((choice) => (
            <button
              key={choice}
              type="button"
              onClick={() => (choice === mine ? setChanging(false) : setPick(choice))}
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-border px-3 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-surface-raised"
            >
              {choice === "yes" ? <Check className="size-4" /> : <X className="size-4" />}
              {choice === "yes" ? "Yes" : "No"}
              {choice === mine && <span className="font-normal text-muted">(current)</span>}
            </button>
          ))}
        </div>
      )}
      <p className={cn("mt-2 text-xs", passed ? "font-semibold text-gain" : failed ? "font-semibold text-loss" : "text-subtle")}>
        {passed
          ? change
            ? `Passed. ${change.label} is now ${change.to}.`
            : "Passed. It will trade once live prices are connected."
          : failed
            ? "Not enough yes votes left to pass"
            : mine
              ? "You can change your vote while voting is open."
              : "Votes are saved on this device for now"}
      </p>
    </div>
  );
}
