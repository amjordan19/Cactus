import { clubSettingsKey, readSaved } from "./settings-store";

/**
 * How a club's votes are counted, from its own settings. One place for every
 * rule, so the vote card, the club page, Proposals and the books agree.
 *
 * Until real members can vote, the other members vote by themselves: one
 * every few seconds after a proposal is posted. Most say yes, some say no,
 * some skip, and some never vote (they're counted as skipped when time runs
 * out). It's the same every time for a given proposal.
 */

export type ClubRules = {
  approval: string;
  abstains: "removed" | "yes" | "no";
  votingMs: number;
  endEarly: boolean;
  cancellation: "none" | "no-votes" | "anytime";
  /** Proposals each member can make per day; null = no limit. */
  perDay: number | null;
  /** Share of club value kept as cash, 0–1. */
  reserve: number;
  big: "match-proposal" | "unanimous";
  stakeRule: string;
};

const MIN = 60_000;

function durationMs(value: string | undefined, custom: string | undefined) {
  if (value === "custom") {
    const [h, m] = (custom ?? "1:00").split(":").map(Number);
    return Math.max(1, (h || 0) * 60 + (m || 0)) * MIN;
  }
  const hit = /^(\d+)(m|h)$/.exec(value ?? "");
  if (!hit) return 30 * MIN;
  return Number(hit[1]) * (hit[2] === "h" ? 60 : 1) * MIN;
}

/** A club's rules as saved on this device (defaults where none are saved). */
export function rulesOf(slug: string): ClubRules {
  const v = readSaved(clubSettingsKey(slug));
  const abstains = v["club.abstains"];
  const cancellation = v["club.cancellation"];
  const limit = /^(\d)-day$/.exec(v["club.proposalLimit"] ?? "");
  const reserve = Number(v["club.cashMaintenance"] ?? "15");
  return {
    approval: v["club.approval"] ?? "75",
    abstains: abstains === "yes" || abstains === "no" ? abstains : "removed",
    votingMs: durationMs(v["club.votingTime"] ?? "30m", v["club.votingTime.custom"]),
    endEarly: v["club.endEarly"] !== "off",
    cancellation: cancellation === "no-votes" || cancellation === "anytime" ? cancellation : "none",
    perDay: limit ? Number(limit[1]) : null,
    reserve: Number.isFinite(reserve) ? reserve / 100 : 0.15,
    big: v["club.bigDecisions"] === "unanimous" ? "unanimous" : "match-proposal",
    stakeRule: v["club.stakeToVote"] ?? "n-over-3",
  };
}

/** The least a member must own to vote, 0–1, from the club's "Stake to vote". */
export function minStakeToVote(slug: string, members: number) {
  const rule = rulesOf(slug).stakeRule;
  const equal = 1 / Math.max(1, members);
  if (rule === "0") return 0;
  if (rule === "n-over-2") return equal / 2;
  if (rule === "n-over-4") return equal / 4;
  return equal / 3;
}

/** True when yes votes reach the club's bar ("75", "majority", "unanimous"). */
export function meetsBar(yes: number, no: number, bar: string) {
  const counted = yes + no;
  if (counted <= 0 || yes <= 0) return false;
  if (bar === "unanimous") return no === 0;
  if (bar === "majority") return yes * 2 > counted;
  const pct = Number(bar);
  return yes / counted >= (Number.isFinite(pct) ? pct : 75) / 100 - 1e-9;
}

/** Plain words for the bar: "75% yes", "Majority", "Unanimous". */
export function barLabel(bar: string) {
  if (bar === "unanimous") return "Unanimous";
  if (bar === "majority") return "Majority";
  return `${bar}% yes`;
}

/** Yes votes needed out of `voters` if everyone votes: for join requests. */
export function yesNeededOf(bar: string, voters: number) {
  for (let y = 0; y <= voters; y++) if (meetsBar(y, voters - y, bar)) return y;
  return voters;
}

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export const STEP_MS = 4000;

export type Proposalish = {
  id: string;
  at?: number;
  yes: number;
  no: number;
  change?: unknown;
  /** Real votes from the server (server clubs): counted as they are, decided by the server. */
  real?: {
    yes: number;
    no: number;
    skipped: number;
    voters: number;
    meCan: boolean;
    status: "open" | "passed" | "failed" | "canceled";
    closesAt: number;
    decidedAt?: number;
    kind: "trade" | "setting" | "join" | "remove";
  };
};

export type Tally = {
  yes: number;
  no: number;
  skipped: number;
  /** Members who can still vote. */
  left: number;
  /** Members who can vote at all (stake to vote). */
  voters: number;
  status: "open" | "passed" | "failed" | "canceled";
  bar: string;
  /** When voting closes (your proposals only). */
  closesAt?: number;
  /** When the result was decided. */
  decidedAt?: number;
  /** Other members' votes or skips so far. */
  othersCast: number;
};

/**
 * Counts a proposal under the club's rules as of `now`. `mine` is your vote;
 * `myShare` your stake, to apply Stake to vote.
 */
export function tally(
  p: Proposalish,
  o: { slug: string; members: number; now: number; mine?: "yes" | "no" | "skip" | null; myShare?: number; canceledAt?: number },
): Tally {
  const r = rulesOf(o.slug);
  const big = !!p.change || p.real?.kind === "join" || p.real?.kind === "remove";
  const bar = big ? (r.big === "unanimous" ? "unanimous" : r.approval) : r.approval;
  if (p.real) {
    // Other members' real votes (from the server) plus yours; the server decides the result.
    const v = p.real;
    const mine = v.meCan ? o.mine : null;
    const yes = v.yes + (mine === "yes" ? 1 : 0);
    const no = v.no + (mine === "no" ? 1 : 0);
    const skipped = v.skipped + (mine === "skip" ? 1 : 0);
    return {
      yes,
      no,
      skipped,
      left: Math.max(0, v.voters - yes - no - skipped),
      voters: v.voters,
      bar,
      closesAt: v.closesAt,
      decidedAt: v.decidedAt,
      othersCast: v.yes + v.no + v.skipped,
      status: v.status,
    };
  }
  const n = Math.max(1, o.members);
  const min = minStakeToVote(o.slug, n);
  const myShare = o.myShare ?? 1 / n;
  // On your own you always decide, even before any money is in.
  const meCan = n === 1 || myShare + 1e-9 >= min;
  const othersShare = n > 1 ? (1 - myShare) / (n - 1) : 0;
  const othersCan = n > 1 && othersShare + 1e-9 >= min;
  const others = othersCan ? n - 1 : 0;
  const voters = others + (meCan ? 1 : 0);

  const mineYes = meCan && o.mine === "yes" ? 1 : 0;
  const mineNo = meCan && o.mine === "no" ? 1 : 0;
  const mineSkip = meCan && o.mine === "skip" ? 1 : 0;
  const mineIn = mineYes + mineNo + mineSkip;

  // Result with the remaining votes all going one way.
  const skipAs = (s: number) => (r.abstains === "yes" ? [s, 0] : r.abstains === "no" ? [0, s] : [0, 0]);
  const outcome = (yes: number, no: number, skipped: number) => {
    const [sy, sn] = skipAs(skipped);
    return meetsBar(yes + sy, no + sn, bar);
  };
  const certain = (yes: number, no: number, skipped: number, left: number) => {
    const a = outcome(yes + left, no, skipped);
    const b = outcome(yes, no + left, skipped);
    const c = outcome(yes, no, skipped + left);
    return a === b && b === c ? a : null;
  };

  // Sample proposals (no time): fixed counts, open until your vote decides them.
  if (!p.at) {
    const yes = p.yes + mineYes;
    const no = p.no + mineNo;
    const left = Math.max(0, voters - yes - no - mineSkip);
    const res = left === 0 ? outcome(yes, no, mineSkip) : r.endEarly ? certain(yes, no, mineSkip, left) : null;
    return { yes, no, skipped: mineSkip, left, voters, bar, othersCast: p.yes + p.no, status: res === null ? "open" : res ? "passed" : "failed" };
  }

  const closesAt = p.at + r.votingMs;
  const until = o.now ? Math.min(o.now, closesAt) : p.at;
  let yes = mineYes;
  let no = mineNo;
  let skipped = mineSkip;
  let cast = 0;
  let decidedAt: number | undefined;
  let result: boolean | null = null;
  const leftNow = () => voters - mineIn - cast;
  const check = (t: number) => {
    const left = leftNow();
    const res = left === 0 ? outcome(yes, no, skipped) : r.endEarly ? certain(yes, no, skipped, left) : null;
    if (res !== null) {
      result = res;
      decidedAt = t;
    }
  };
  check(p.at);
  for (let i = 0; i < others && result === null; i++) {
    const t = p.at + (i + 1) * STEP_MS;
    if (t > until) break;
    const h = hash(`${p.id}:${i}`);
    if (h % 6 === 5) continue; // never votes
    cast++;
    if (h % 5 === 0) no++;
    else if (h % 7 === 3) skipped++;
    else yes++;
    check(t);
  }
  // Time's up: anyone who hasn't voted is counted as skipped.
  if (result === null && o.now >= closesAt) {
    const missing = leftNow();
    skipped += missing;
    cast += missing;
    result = outcome(yes, no, skipped);
    decidedAt = closesAt;
  }
  const left = Math.max(0, leftNow());
  if (o.canceledAt && (decidedAt === undefined || o.canceledAt < decidedAt))
    return { yes, no, skipped, left, voters, bar, closesAt, decidedAt: o.canceledAt, othersCast: cast, status: "canceled" };
  return {
    yes,
    no,
    skipped,
    left,
    voters,
    bar,
    closesAt,
    decidedAt,
    othersCast: cast,
    status: result === null ? "open" : result ? "passed" : "failed",
  };
}

/** "Closes in 12 min", "Closes in 2 hr 5 min". */
export function closesInLabel(closesAt: number, now: number) {
  const mins = Math.max(1, Math.ceil((closesAt - now) / MIN));
  if (mins < 60) return `Closes in ${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `Closes in ${h} hr${m ? ` ${m} min` : ""}`;
}

/** Your proposals in a club so far today (on this device). */
export function proposalsToday(list: { club: string; at: number }[], slug: string, now: number) {
  const start = new Date(now || Date.now());
  start.setHours(0, 0, 0, 0);
  return list.filter((p) => p.club === slug && p.at >= start.getTime()).length;
}

/** Spelled-out counts for rule messages. */
export const countWord = (n: number) => ["zero", "one", "two", "three"][n] ?? String(n);
