"use client";

import { Clean } from "@/components/ui/clean";
import { ArrowLeftRight, Check, ChevronDown, Settings2, UserMinus, UserPlus, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { useEffect, useState } from "react";
import { applyClubSetting } from "@/lib/settings-store";
import { cancelProposal, castVote, useLocalData } from "@/lib/local-store";
import { useNow } from "@/lib/vote-sim";
import { stakeNeeded, useBooks } from "@/lib/books";
import { barLabel, closesInLabel, rulesOf, tally } from "@/lib/tally";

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
  /** A request to join the club (server clubs). */
  join?: { name: string; amount: number };
  /** A vote to remove a member; `me` when it's you. */
  remove?: { name: string; me: boolean };
  /** Real votes from the server. */
  real?: import("@/lib/club-server").RealCount;
};

/** True once a proposal has passed, failed or been canceled. */
export function isDone(
  p: VoteCardProposal,
  o: { slug?: string; members: number; mine?: "yes" | "no" | "skip" | null; now: number; myShare?: number; canceledAt?: number },
) {
  return tally(p, { ...o, slug: o.slug ?? "" }).status !== "open";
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
  /** The club's slug: when given, members under the club's stake to vote can't vote. */
  slug?: string;
}) {
  const book = useBooks().get(slug ?? "");
  const minStake = slug && book ? stakeNeeded(book) : 0;
  const myStake = book?.share ?? 1;
  const blocked = myStake < minStake;
  const data = useLocalData();
  const mine = data.votes[p.id] ?? null;
  const [pick, setPick] = useState<"yes" | "no" | "skip" | null>(null);
  const [changing, setChanging] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const now = useNow();
  const t = tally(p, { slug: slug ?? "", members, now, mine, myShare: book?.share, canceledAt: data.canceled?.[p.id] });
  const { yes, no, skipped, left } = t;
  const passed = t.status === "passed";
  const failed = t.status === "failed";
  const canceled = t.status === "canceled";
  const change = p.change;
  const real = !!p.real;
  const rules = rulesOf(slug ?? "");
  const mineToCancel =
    p.proposer === "You" &&
    t.status === "open" &&
    (rules.cancellation === "anytime" || (rules.cancellation === "no-votes" && t.othersCast === 0));

  // A settings change takes effect as soon as its vote passes.
  useEffect(() => {
    // Server clubs get their settings from the server instead.
    if (passed && change && !real) applyClubSetting(change.club, change.settingId, change.value, change.custom);
  }, [passed, change, real]);

  const [open, setOpen] = useState(false);
  const status = passed
    ? "Passed"
    : failed
      ? "Rejected"
      : canceled
        ? "Canceled"
        : t.closesAt && now
          ? closesInLabel(t.closesAt, now)
          : (p.closesIn ?? "Open");
  const voting = t.status === "open";
  const total = Math.max(1, t.voters);
  const pill = (choice: "yes" | "no" | "skip") =>
    choice === "yes"
      ? "bg-gain text-white dark:text-black"
      : choice === "no"
        ? "bg-loss text-white dark:text-black"
        : "bg-foreground text-background";

  return (
    <div className="w-full max-w-md rounded-2xl border border-border bg-surface px-4 py-3 text-left shadow-sm">
      <div className="flex items-center gap-1.5 text-xs font-medium text-muted">
        {change ? (
          <Settings2 className="size-3.5" />
        ) : p.join ? (
          <UserPlus className="size-3.5" />
        ) : p.remove ? (
          <UserMinus className="size-3.5" />
        ) : (
          <ArrowLeftRight className="size-3.5" />
        )}
        <span className="truncate">
          {change ? "Setting" : p.join ? "New member" : p.remove ? "Remove member" : "Trade"}
          {showClub && p.club ? ` · ${p.club}` : ""}
        </span>
        <span
          className={cn(
            "ml-auto shrink-0 font-semibold",
            passed ? "text-gain" : failed ? "text-loss" : canceled ? "text-subtle" : "text-muted",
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
          ) : p.join ? (
            `Let ${p.join.name} join${p.join.amount > 0 ? ` with ${usd.format(p.join.amount)}` : ""}`
          ) : p.remove ? (
            p.remove.me ? "Remove you from the club" : `Remove ${p.remove.name} from the club`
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
            {!change && !p.join && !p.remove && ` · about ${usd.format((p.shares ?? 0) * (p.price ?? 0))}`}
          </p>
          {p.note && <p className="text-foreground">&ldquo;<Clean text={p.note} />&rdquo;</p>}
          <p className="tabular text-xs">
            {yes} yes · {no} no{skipped ? ` · ${skipped} skipped` : ""}
            {voting ? ` · ${left} left to vote` : ""} · needs {barLabel(t.bar).toLowerCase()}
          </p>
        </div>
      )}

      <div className="mt-2.5 flex items-center gap-2.5">
        <div className="flex h-1.5 flex-1 overflow-hidden rounded-full bg-surface-raised">
          <span className="bg-gain transition-all" style={{ width: `${(yes / total) * 100}%` }} />
          <span className="bg-loss transition-all" style={{ width: `${(no / total) * 100}%` }} />
          <span className="bg-border-strong transition-all" style={{ width: `${(skipped / total) * 100}%` }} />
        </div>
        <span className="tabular shrink-0 text-xs text-muted">
          {yes} yes · {no} no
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
            {pick === "skip" ? "Confirm skip" : `Confirm ${pick}`}
          </button>
        </div>
      ) : mine && !changing ? (
        <div className="mt-2.5 flex items-center justify-between text-sm">
          <span
            className={cn(
              "inline-flex items-center gap-1 font-semibold",
              mine === "yes" ? "text-gain" : mine === "no" ? "text-loss" : "text-muted",
            )}
          >
            {mine === "yes" ? <Check className="size-4" /> : mine === "no" ? <X className="size-4" /> : null}
            {mine === "skip" ? "You skipped" : `You voted ${mine}`}
          </span>
          {voting && (
            <button type="button" onClick={() => setChanging(true)} className="font-semibold text-muted hover:text-foreground">
              Change
            </button>
          )}
        </div>
      ) : voting && p.remove?.me ? (
        <p className="mt-2.5 text-sm text-muted">You can&apos;t vote on your own removal.</p>
      ) : voting && blocked ? (
        <p className="mt-2.5 text-sm text-muted">
          {myStake > 0 ? `You need a ${(minStake * 100).toFixed(1)}% stake to vote. Yours is ${(myStake * 100).toFixed(1)}%.` : "Add money to the club to vote."}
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
          {mine !== "skip" && (
            <button
              type="button"
              onClick={() => setPick("skip")}
              className="col-span-2 text-xs font-semibold text-muted hover:text-foreground"
            >
              Skip this vote
            </button>
          )}
        </div>
      ) : null}

      {mineToCancel &&
        (confirmCancel ? (
          <div className="mt-2 flex items-center justify-between gap-2 text-sm">
            <span className="text-muted">Cancel this proposal?</span>
            <span className="flex gap-3 font-semibold">
              <button type="button" onClick={() => setConfirmCancel(false)} className="text-muted hover:text-foreground">
                Keep it
              </button>
              <button type="button" onClick={() => cancelProposal(p.id)} className="text-loss">
                Cancel proposal
              </button>
            </span>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmCancel(true)}
            className="mt-2 text-xs font-semibold text-muted hover:text-foreground"
          >
            Cancel proposal
          </button>
        ))}
    </div>
  );
}
