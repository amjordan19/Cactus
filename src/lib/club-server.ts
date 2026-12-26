"use client";

import { useSyncExternalStore } from "react";
import { backendOn, supabase } from "./backend";
import { findInCatalog } from "./catalog";
import { getSymbolSeries, instruments, liveQuotes } from "./sample-market";
import { clubSettingsKey, readSaved, writeSaved } from "./settings-store";
import type { ClubPayout, ClubWithdrawal, JoinRequest, MyClub, MyTrade, StoredProposal } from "./local-store";

/**
 * Money on the server: your own trades, the clubs you're in (members,
 * stakes, cash, trades), join requests and every proposal and vote.
 *
 * Screens keep reading the device data's shapes: this turns the server's
 * rows into them (trades, myClubs, proposals, votes, ...) and useLocalData()
 * swaps them in when you're signed in. Changes go through the database
 * functions in supabase/migrations/0005_money.sql, which check the rules.
 *
 * Prices: until the live feed exists, the app sends the price it shows
 * (the Finnhub snapshot, same as on screen) with each request.
 */

type TradeRow = { id: string; user_id: string | null; club_id: string | null; symbol: string; shares: number; price_cents: number; proposal_id: string | null; at: string; moved_club?: string | null };
type ClubRow = { id: string; slug: string; name: string; code: string; start_cents: number; cash_cents: number; settings: Record<string, string>; created_at: string; created_by?: string | null; photo?: string | null };
type MemberRow = { club_id: string; user_id: string; paid_in_cents: number; stake: number; joined_at: string; left_at: string | null };
// The people in these are null once they delete their account.
type FlowRow = { club_id: string; user_id: string | null; kind: "start" | "join" | "add" | "leave" | "withdraw"; amount_cents: number; at: string; value_cents?: number | null };
type ProposalRow = {
  id: string;
  club_id: string;
  proposer: string | null;
  kind: "trade" | "setting" | "join" | "remove";
  /** For a removal: the member the club is voting on. */
  target: string | null;
  action: "Buy" | "Sell" | null;
  symbol: string | null;
  shares: number | null;
  price_cents: number | null;
  change: StoredProposal["change"] | null;
  amount_cents: number | null;
  note: string;
  status: "open" | "passed" | "failed" | "canceled";
  closes_at: string;
  created_at: string;
  decided_at: string | null;
  result: string | null;
  filled_price_cents: number | null;
};
type VoteRow = { proposal_id: string; user_id: string; choice: "yes" | "no" | "skip" };
type Person = { id: string; handle: string; name: string; avatar?: string | null };
/** Away hours a member set (Away mode). */
export type AwayRow = { id: string; user_id: string; starts_at: string; ends_at: string };

export type MoneyState = {
  ready: boolean;
  me: string | null;
  trades: TradeRow[];
  clubs: ClubRow[];
  members: MemberRow[];
  flows: FlowRow[];
  proposals: ProposalRow[];
  votes: VoteRow[];
  away: AwayRow[];
  people: Record<string, Person>;
};

const empty: MoneyState = { ready: false, me: null, trades: [], clubs: [], members: [], flows: [], proposals: [], votes: [], away: [], people: {} };
let state: MoneyState = empty;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

let started = false;
let loading: Promise<void> | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;

function start() {
  if (started || !backendOn || typeof window === "undefined") return;
  started = true;
  const sb = supabase();
  sb.auth.onAuthStateChange((event, session) => {
    if (!session) {
      state = empty;
      emit();
      return;
    }
    if (event === "SIGNED_IN" || event === "INITIAL_SESSION") setTimeout(() => void reload(), 0);
  });
  // Votes, trades, joins and rule changes by any member show up here live.
  const ch = sb.channel("money");
  for (const table of ["proposals", "votes", "trades", "club_members", "club_flows", "clubs", "away_times"])
    ch.on("postgres_changes", { event: "*", schema: "public", table }, later);
  ch.subscribe();
}

function later() {
  clearTimeout(timer);
  timer = setTimeout(() => void reload(), 300);
}

export function reload(): Promise<void> {
  if (loading) return loading.then(() => reload());
  loading = (async () => {
    const sb = supabase();
    const { data: auth } = await sb.auth.getSession();
    const me = auth.session?.user.id ?? null;
    if (!me) {
      state = empty;
      return;
    }
    // Row-level security returns only what you may see: your trades, your
    // clubs (and clubs you left, by name), their members, trades and votes.
    const [trades, clubs, members, flows, proposals, votes, away] = await Promise.all([
      // Every column, so moved_club comes along once 0016 is applied.
      sb.from("trades").select("*").order("at").limit(5000),
      // Every column: photo is there once 0021 is applied.
      sb.from("clubs").select("*"),
      sb.from("club_members").select("club_id, user_id, paid_in_cents, stake, joined_at, left_at"),
      // Every column: value_cents is there once 0018 is applied.
      sb.from("club_flows").select("*").order("at"),
      sb.from("proposals").select("*").order("created_at").limit(2000),
      sb.from("votes").select("proposal_id, user_id, choice"),
      // Yours and your clubmates' away hours (missing until 0007 is applied).
      sb.from("away_times").select("id, user_id, starts_at, ends_at").gt("ends_at", new Date(Date.now() - 7 * 86_400_000).toISOString()),
    ]);
    const memberRows = (members.data ?? []) as MemberRow[];
    const proposalRows = (proposals.data ?? []) as ProposalRow[];
    const ids = new Set<string>([me, ...memberRows.map((m) => m.user_id), ...proposalRows.flatMap((p) => [p.proposer, p.target].filter((x): x is string => !!x))]);
    const { data: profs } = await sb.from("profiles").select("id, handle, name, avatar").in("id", [...ids]);
    state = {
      ready: true,
      me,
      trades: ((trades.data ?? []) as TradeRow[]).map((t) => ({ ...t, shares: Number(t.shares) })),
      clubs: (clubs.data ?? []) as ClubRow[],
      members: memberRows.map((m) => ({ ...m, stake: Number(m.stake) })),
      flows: (flows.data ?? []) as FlowRow[],
      proposals: proposalRows.map((p) => ({ ...p, shares: p.shares == null ? null : Number(p.shares) })),
      votes: (votes.data ?? []) as VoteRow[],
      away: (away.data ?? []) as AwayRow[],
      people: Object.fromEntries(((profs ?? []) as Person[]).map((p) => [p.id, p])),
    };
    // Each club's rules live on the server; the rule screens read the device copy.
    for (const c of state.clubs) {
      const key = clubSettingsKey(c.slug);
      if (JSON.stringify(readSaved(key)) !== JSON.stringify(c.settings ?? {})) writeSaved(c.settings ?? {}, key);
    }
    void settleDue();
  })().finally(() => {
    loading = null;
    emit();
  });
  return loading;
}

function subscribe(cb: () => void) {
  start();
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/** The current server money state, outside React. */
export const moneyState = () => state;

/** Everything about your money on the server (empty with the server off or signed out). */
export function useMoney(): MoneyState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => empty,
  );
}

/* ------------------------------------------------------------------------ */
/* Prices                                                                   */
/* ------------------------------------------------------------------------ */

/** The price the app shows for a stock (the saved real quote), in cents. */
export function priceCents(symbol: string) {
  const p = liveQuotes[symbol]?.price ?? getSymbolSeries(symbol, "1D").at(-1)!.v;
  return Math.max(1, Math.round(p * 100));
}

/** Prices for everything a club holds (plus any extra symbols), for the server. */
function pricesFor(clubId: string | null, extra: string[] = []) {
  const syms = new Set(extra.filter(Boolean));
  if (clubId) for (const t of state.trades) if (t.club_id === clubId) syms.add(t.symbol);
  return Object.fromEntries([...syms].map((s) => [s, priceCents(s)]));
}

/* ------------------------------------------------------------------------ */
/* The device data's shapes                                                 */
/* ------------------------------------------------------------------------ */

const ms = (iso: string | null | undefined) => (iso ? Date.parse(iso) : 0);
/** How long a turned-down join request stays on screen before it goes away. */
const DECLINED_SHOWN_MS = 86_400_000;
const dollars = (c: number | null | undefined) => (c ?? 0) / 100;
const firstName = (s: MoneyState, id: string | null) => (id === s.me ? "You" : (s.people[id ?? ""]?.name ?? "Someone").split(" ")[0]);

/** The least stake to vote, from a club's rules (same rule as the server's). */
function minStake(settings: Record<string, string>, members: number) {
  const equal = 1 / Math.max(1, members);
  const rule = settings?.["club.stakeToVote"] ?? "n-over-3";
  return equal * (rule === "0" ? 0 : rule === "n-over-2" ? 0.5 : rule === "n-over-4" ? 0.25 : 1 / 3);
}

/** Real vote counts for the vote cards. Your own vote is left out: screens add it. */
export type RealCount = {
  yes: number;
  no: number;
  skipped: number;
  voters: number;
  meCan: boolean;
  status: ProposalRow["status"];
  closesAt: number;
  decidedAt?: number;
  result?: string;
  kind: ProposalRow["kind"];
};

/** True when the member is away at any point between the two times. */
export function awayBetween(s: MoneyState, uid: string, t0: number, t1: number) {
  return s.away.some((a) => a.user_id === uid && ms(a.starts_at) < t1 && ms(a.ends_at) > t0);
}

/** The away hours a member is in right now, if any. */
export function awayNow(s: MoneyState, uid: string, now = Date.now()) {
  return s.away.find((a) => a.user_id === uid && ms(a.starts_at) <= now && ms(a.ends_at) > now);
}

function countOf(s: MoneyState, p: ProposalRow): RealCount {
  const club = s.clubs.find((c) => c.id === p.club_id);
  const active = s.members.filter((m) => m.club_id === p.club_id && !m.left_at);
  const min = minStake(club?.settings ?? {}, active.length);
  // Before anyone puts money in, every member can vote.
  const funded = active.some((m) => m.stake > 0);
  const awayOn = (club?.settings ?? {})["club.awayMode"] !== "off";
  const voted = new Set(s.votes.filter((v) => v.proposal_id === p.id).map((v) => v.user_id));
  // Same rule as the server: the member being removed doesn't vote, and a
  // vote doesn't wait on members who are away (unless they vote anyway).
  const can = new Set(
    active
      .filter((m) => (!funded || (m.stake > 0 && m.stake + 1e-9 >= min)) && m.user_id !== p.target)
      .filter((m) => !(awayOn && !voted.has(m.user_id) && awayBetween(s, m.user_id, ms(p.created_at), ms(p.closes_at))))
      .map((m) => m.user_id),
  );
  const others = s.votes.filter((v) => v.proposal_id === p.id && v.user_id !== s.me && can.has(v.user_id));
  return {
    yes: others.filter((v) => v.choice === "yes").length,
    no: others.filter((v) => v.choice === "no").length,
    skipped: others.filter((v) => v.choice === "skip").length,
    voters: can.size,
    meCan: !!s.me && can.has(s.me),
    status: p.status,
    closesAt: ms(p.closes_at),
    decidedAt: p.decided_at ? ms(p.decided_at) : undefined,
    result: p.result ?? undefined,
    kind: p.kind,
  };
}

/** Your device-data fields, built from the server. Null when not signed in to the server. */
export function moneyOf(s: MoneyState) {
  if (!s.me) return null;
  const me = s.me;
  const slugOf = (id: string) => s.clubs.find((c) => c.id === id)?.slug ?? id;
  const mine = s.members.filter((m) => m.user_id === me);

  const trades: MyTrade[] = s.trades
    .filter((t) => t.user_id === me)
    .map((t) => ({ id: t.id, at: ms(t.at), symbol: t.symbol, name: instruments[t.symbol]?.name ?? findInCatalog(t.symbol)?.name ?? t.symbol, shares: t.shares, price: dollars(t.price_cents), ...(t.moved_club ? { from: s.clubs.find((c) => c.id === t.moved_club)?.name ?? "a club" } : {}) }));

  // Shares a member took out: same moment as that member's withdrawal or leave.
  const movedTo = (t: TradeRow) => {
    const f = s.flows.find((x) => x.club_id === t.club_id && (x.kind === "leave" || x.kind === "withdraw") && x.at === t.at);
    return f ? (s.people[f.user_id ?? ""]?.name ?? "Someone").split(" ")[0] : "a member";
  };

  const myClubs: MyClub[] = mine
    .filter((m) => !m.left_at)
    .flatMap((m) => {
      const c = s.clubs.find((x) => x.id === m.club_id);
      if (!c) return [];
      const active = s.members.filter((x) => x.club_id === c.id && !x.left_at).sort((a, b) => ms(a.joined_at) - ms(b.joined_at));
      return [
        {
          slug: c.slug,
          name: c.name,
          members: active.map((x) => firstName(s, x.user_id)),
          start: dollars(c.start_cents),
          at: ms(m.joined_at),
          code: c.code,
          trades: s.trades.filter((t) => t.club_id === c.id).map((t) => ({ symbol: t.symbol, shares: t.shares, price: dollars(t.price_cents), at: ms(t.at), ...(t.moved_club ? { movedTo: movedTo(t) } : {}) })),
          joinedFrom: s.flows.some((f) => f.club_id === c.id && f.user_id === me && f.kind === "start") ? undefined : "code",
          paidIn: dollars(m.paid_in_cents),
          adds: s.flows
            .filter((f) => f.club_id === c.id && f.user_id === me && f.kind === "add" && ms(f.at) >= ms(m.joined_at))
            .map((f) => ({ amount: dollars(f.amount_cents), t: ms(f.at), worth: dollars(f.value_cents) })),
          share: m.stake,
          // Buy-ins after the start and what members took out move the club's cash.
          deposits: s.flows.filter((f) => f.club_id === c.id && f.kind !== "start").map((f) => ({ amount: dollars(f.amount_cents), t: ms(f.at) })),
          server: {
            id: c.id,
            stakes: Object.fromEntries(active.map((x) => [firstName(s, x.user_id), x.stake])),
            cash: dollars(c.cash_cents),
          },
        },
      ];
    });

  // Every time you left a club, with what you had put in that time. Built from
  // the money rows, so a club you left and joined again still counts.
  const payouts: ClubPayout[] = mine.flatMap((m) => {
    const c = s.clubs.find((x) => x.id === m.club_id);
    if (!c) return [];
    const out: ClubPayout[] = [];
    let put: FlowRow | undefined;
    let adds: { amount: number; t: number }[] = [];
    for (const f of s.flows.filter((x) => x.club_id === m.club_id && x.user_id === me)) {
      if (f.kind === "withdraw") continue;
      if (f.kind === "add") adds.push({ amount: dollars(f.amount_cents), t: ms(f.at) });
      else if (f.kind !== "leave") put = f;
      else if (put) {
        out.push({ slug: c.slug, name: c.name, paidIn: dollars(put.amount_cents), adds, joinedAt: ms(put.at), amount: -dollars(f.amount_cents), at: ms(f.at) });
        put = undefined;
        adds = [];
      }
    }
    return out;
  });

  // Money you took out of a club while staying in it.
  const withdrawals: ClubWithdrawal[] = s.flows
    .filter((f) => f.user_id === me && f.kind === "withdraw")
    .map((f) => {
      const c = s.clubs.find((x) => x.id === f.club_id);
      return { slug: c?.slug ?? f.club_id, name: c?.name ?? "a club", amount: -dollars(f.amount_cents), at: ms(f.at) };
    });

  // Your requests to join clubs you're not in yet. A turned-down one shows
  // for a day, then goes away on its own.
  const shownSince = Date.now() - DECLINED_SHOWN_MS;
  const joinRequests: JoinRequest[] = s.proposals
    .filter((p) => p.kind === "join" && p.proposer === me && (p.status === "open" || (p.status === "failed" && ms(p.decided_at ?? p.closes_at) > shownSince)))
    .map((p) => {
      const c = s.clubs.find((x) => x.id === p.club_id);
      return {
        id: p.id,
        slug: c?.slug ?? p.club_id,
        amount: dollars(p.amount_cents),
        at: ms(p.created_at),
        ...(p.status === "failed" ? { status: "declined" as const } : {}),
        server: { name: c?.name ?? "Club", state: p.status === "failed" ? ("declined" as const) : ("pending" as const) },
      };
    });

  // Proposals in your clubs (trades, rule changes and people asking to join).
  const active = new Set(mine.filter((m) => !m.left_at).map((m) => m.club_id));
  const proposals: StoredProposal[] = s.proposals
    .filter((p) => active.has(p.club_id))
    .map((p) => {
      const slug = slugOf(p.club_id);
      return {
        id: p.id,
        club: slug,
        action: p.action ?? undefined,
        symbol: p.symbol ?? undefined,
        shares: p.shares ?? undefined,
        price: p.filled_price_cents ? dollars(p.filled_price_cents) : p.price_cents ? dollars(p.price_cents) : undefined,
        change: p.change ? { ...p.change, club: slug } : undefined,
        join: p.kind === "join" ? { name: (s.people[p.proposer ?? ""]?.name ?? "Someone").split(" ")[0], amount: dollars(p.amount_cents) } : undefined,
        remove: p.kind === "remove" && p.target ? { name: (s.people[p.target]?.name ?? "Someone").split(" ")[0], me: p.target === me } : undefined,
        note: p.note,
        at: ms(p.created_at),
        yes: 0,
        no: 0,
        needed: 0,
        proposer: firstName(s, p.proposer),
        real: countOf(s, p),
      };
    });

  const votes = Object.fromEntries(s.votes.filter((v) => v.user_id === me).map((v) => [v.proposal_id, v.choice])) as Record<string, "yes" | "no" | "skip">;
  const canceled = Object.fromEntries(s.proposals.filter((p) => p.status === "canceled").map((p) => [p.id, ms(p.decided_at)]));
  return { trades, myClubs, payouts, withdrawals, joinRequests, proposals, votes, canceled };
}

/* ------------------------------------------------------------------------ */
/* Changes                                                                  */
/* ------------------------------------------------------------------------ */

/** Plain words for a refused request. */
function reason(message: string) {
  const m = message.toLowerCase();
  if (m.includes("failed to fetch")) return "Can't reach Cactus. Check your connection.";
  return message.charAt(0).toUpperCase() + message.slice(1).replace(/\.$/, "") + ".";
}

async function call<T>(fn: string, args: Record<string, unknown>): Promise<{ data?: T; error?: string }> {
  start();
  const { data, error } = await supabase().rpc(fn, args);
  await reload();
  return error ? { error: reason(error.message) } : { data: data as T };
}

const clubId = (slug: string) => state.clubs.find((c) => c.slug === slug)?.id;

/** Asks the server to decide votes whose time ran out while nobody was looking. */
async function settleDue() {
  const now = Date.now();
  const due = state.proposals.filter((p) => p.status === "open" && ms(p.closes_at) <= now);
  if (!due.length) return;
  for (const p of due) await supabase().rpc("settle", { pid: p.id, prices: pricesFor(p.club_id, [p.symbol ?? ""]) });
  await reload();
}

export const money = {
  /** True when money is on the server right now (server on and signed in). */
  live: () => backendOn && signedInId() !== null,
  // The server fills at the latest real price; the price sent is only what the app showed.
  trade: (t: { symbol: string; shares: number; price: number }) =>
    call<string>("place_trade", { symbol: t.symbol, shares: t.shares, price_cents: Math.round(t.price * 100) }),
  /** The price a trade filled at, once it's loaded. */
  filledPrice: (id: string) => {
    const t = state.trades.find((x) => x.id === id);
    return t ? dollars(t.price_cents) : undefined;
  },
  createClub: (name: string, start: number, settings: Record<string, string>) =>
    call<{ slug: string; code: string }>("create_club", { name, start_cents: Math.round(start * 100), settings }),
  preview: async (code: string) => {
    const { data, error } = await supabase().rpc("club_preview", { code });
    if (error) return null;
    return data as {
      slug: string;
      name: string;
      cash_cents: number;
      settings: Record<string, string>;
      member: boolean;
      pending: boolean;
      members: string[];
      holdings: { symbol: string; shares: number }[];
      // From 0012: money put in less payouts, when it started, and its history.
      paid_in_cents?: number;
      created_at?: string;
      history?: {
        start_cents: number;
        trades: { symbol: string; shares: number; price_cents: number; at: string }[];
        flows: { amount_cents: number; at: string }[];
      };
    } | null;
  },
  requestJoin: (code: string, amount: number, holdings: string[]) =>
    call<{ status: "joined" | "pending"; slug: string }>("request_join", {
      code,
      amount_cents: Math.round(amount * 100),
      prices: Object.fromEntries(holdings.map((h) => [h, priceCents(h)])),
    }),
  cancelJoin: (id: string) => call("cancel_join", { pid: id }),
  leave: (slug: string) => {
    const id = clubId(slug);
    return id ? call<number>("leave_club", { club: id, prices: pricesFor(id) }) : Promise.resolve({ error: "Club not found." });
  },
  addMoney: (slug: string, amount: number) => {
    const id = clubId(slug);
    return id ? call<number>("add_money", { club: id, amount_cents: Math.round(amount * 100) }) : Promise.resolve({ error: "Club not found." });
  },
  withdraw: (slug: string, amount: number) => {
    const id = clubId(slug);
    return id ? call<number>("withdraw", { club: id, amount_cents: Math.round(amount * 100) }) : Promise.resolve({ error: "Club not found." });
  },
  propose: (p: StoredProposal) => {
    const id = clubId(p.club);
    if (!id) return Promise.resolve({ error: "Club not found." });
    return call<string>("propose", {
      club: id,
      kind: p.change ? "setting" : "trade",
      action: p.action ?? null,
      symbol: p.symbol ?? null,
      shares: p.shares ?? null,
      price_cents: p.price ? Math.round(p.price * 100) : null,
      change: p.change ?? null,
      note: p.note ?? "",
      prices: pricesFor(id, [p.symbol ?? ""]),
    });
  },
  vote: (pid: string, choice: "yes" | "no" | "skip") => {
    const p = state.proposals.find((x) => x.id === pid);
    return call<string>("cast_vote", { pid, choice, prices: pricesFor(p?.club_id ?? null, [p?.symbol ?? ""]) });
  },
  cancel: (pid: string) => call("cancel_proposal", { pid }),
  /** Proposes removing a member (by first name as screens show it). */
  proposeRemoval: (slug: string, memberId: string, note: string) => {
    const id = clubId(slug);
    if (!id) return Promise.resolve({ error: "Club not found." });
    return call<string>("propose_removal", { club: id, member: memberId, note, prices: pricesFor(id) });
  },
  /** Members of a club with their ids, for removing someone. */
  membersOf: (slug: string) => {
    const id = clubId(slug);
    return state.members
      .filter((m) => m.club_id === id && !m.left_at)
      .map((m) => ({ id: m.user_id, name: firstName(state, m.user_id), handle: state.people[m.user_id]?.handle, avatar: state.people[m.user_id]?.avatar, me: m.user_id === state.me, away: awayNow(state, m.user_id) }));
  },
  setAway: (start: Date, end: Date) => call<string>("set_away", { starts_at: start.toISOString(), ends_at: end.toISOString() }),
  cancelAway: (id: string) => call("cancel_away", { away: id }),
  /** Away switched on now, until switched off. */
  goAway: () => call<string>("go_away", {}),
  comeBack: () => call("come_back", {}),
  /** Clubs set to Public (open or request to join). */
  findClubs: async () => {
    const { data, error } = await supabase().rpc("find_clubs");
    if (error) return null;
    return data as {
      slug: string;
      name: string;
      code: string;
      open: boolean;
      members: number;
      member: boolean;
      created_at: string;
      description?: string;
      // From 0012, for the all-time return.
      cash_cents?: number;
      paid_in_cents?: number;
      holdings?: { symbol: string; shares: number }[];
    }[];
  },
  isServerClub: (slug: string) => state.clubs.some((c) => c.slug === slug),
  clubId,
};

function signedInId(): string | null {
  try {
    return (JSON.parse(localStorage.getItem("cactus.session.v1") ?? "null") as { id?: string } | null)?.id ?? null;
  } catch {
    return null;
  }
}
