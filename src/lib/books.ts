import { useEffect, useMemo } from "react";
import { findInCatalog } from "./catalog";
import { quote, type Holding } from "./holdings";
import { approveJoin, declineJoin, markExecuted, PAPER_AMOUNT, useLocalData, type JoinRequest, type LocalData, type MyClub } from "./local-store";
import { othersIn, sampleInvites, type SampleInvite } from "./sample-invites";
import { clubSettingsKey, readSaved } from "./settings-store";
import { minStakeToVote, rulesOf, tally, yesNeededOf, type Proposalish as TallyProposal } from "./tally";
import { conversations, majority, sampleVotes } from "./sample-chats";
import { getSymbolSeries, inSnapshot, instruments, liveQuotes, registerQuote, type Account, type Trade } from "./sample-market";
import { clubs as sampleClubs, individualAccount, individualActivity, type ActivityItem, type TotalPart } from "./sample-portfolio";
import { useNow } from "./vote-sim";
import { usePriceVersion } from "./live-prices";

/**
 * The books of every account you can see: your own and each club. Each is the
 * sample starting point plus what you did on this device: your trades, club
 * trades whose votes passed, clubs you started or joined, clubs you left.
 * Screens read holdings, cash, chart history and activity from here.
 */
export type Book = {
  slug: string;
  name: string;
  members: string[];
  /** People invited who haven't joined yet. */
  invited: string[];
  start: number;
  account: Account;
  holdings: Holding[];
  cash: number;
  activity: ActivityItem[];
  openVotes: number;
  /** Started or joined on this device (not a sample club). */
  local: boolean;
  /** Invite code (clubs). */
  code?: string;
  /** Has a club chat in Messages. */
  chat: boolean;
  /** Your part of it: 1 for your own account; for a club, what you put in over its starting cash. */
  share: number;
  /** Today's gain, with anything bought or sold today measured from its trade price. */
  dayChange: number;
  /** When you made or joined it on this device. */
  joinedAt?: number;
  /** Each member's part of the club, 0–1. */
  stakes: Record<string, number>;
  /** What you put in (clubs made or joined on this device). */
  paidIn?: number;
  /** Money you added after making or joining it, and what the club was worth just before. */
  adds?: { amount: number; t: number; worth: number }[];
  /** What you took out since, while staying in. */
  takenOut?: number;
};

/** What a club is worth now: its cash plus its holdings at today's prices. */
export function inviteValue(inv: SampleInvite) {
  return (inv.trades ?? []).reduce((v, t) => v + t.shares * (priceOf(t.symbol) - t.price), inv.start);
}

export { minStakeToVote } from "./tally";

/** True once any member has money in the club. */
export const isFunded = (b: Book) => Object.values(b.stakes).some((s) => s > 0);

/** The least stake to vote in a club you're in: none until someone puts money in, then always more than $0. */
export const stakeNeeded = (b: Book) => (isFunded(b) ? Math.max(1e-9, minStakeToVote(b.slug, b.members.length)) : 0);

/** How a request to join is decided, from the club's own rules (Privacy and Big decisions). */
export function joinRule(slug: string, existing: number) {
  const r = rulesOf(slug);
  const open = readSaved(clubSettingsKey(slug))["club.visibility"] === "public-open";
  return { open, needed: open ? 0 : yesNeededOf(r.big === "unanimous" ? "unanimous" : r.approval, existing) };
}

/** Where each of your join requests stands. Other members vote by themselves for now. */
type RequestView = JoinRequest & {
  name: string;
  /** The sample invite (device-only requests). */
  inv?: SampleInvite;
  existing: number;
  needed: number;
  yes: number;
  no: number;
  state: "pending" | "approved" | "declined";
};

function joinRequests(data: LocalData, now: number): RequestView[] {
  return (data.joinRequests ?? []).flatMap((r): RequestView[] => {
    if (r.server)
      // On the server the club's members vote; how it stands shows in the club's chat.
      return [{ ...r, name: r.server.name, existing: 0, needed: 0, yes: 0, no: 0, state: r.server.state }];
    const inv = sampleInvites.find((i) => i.slug === r.slug);
    if (!inv) return [];
    const existing = othersIn(inv).length;
    const rule = joinRule(r.slug, existing);
    // Sample members say yes, one every few seconds, until real members can vote.
    const cast = rule.open ? 0 : Math.min(existing, Math.max(0, Math.floor((now - r.at) / 4000)));
    const v = { yes: cast, no: 0 };
    const state: "pending" | "approved" | "declined" =
      r.status === "declined" ? "declined" : rule.open || v.yes >= rule.needed ? "approved" : v.no > existing - rule.needed ? "declined" : "pending";
    return [{ ...r, name: inv.name, inv, existing, needed: rule.needed, yes: v.yes, no: v.no, state }];
  });
}

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const day = (t: number) =>
  new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/New_York" });

export function nameOf(symbol: string) {
  return instruments[symbol]?.name ?? findInCatalog(symbol)?.name ?? symbol;
}

/** Latest price: the saved real quote, or the end of the sample series. */
export function priceOf(symbol: string) {
  return liveQuotes[symbol]?.price ?? getSymbolSeries(symbol, "1D").at(-1)!.v;
}

/** Tickers outside the saved prices get a flat quote at the price you traded. */
function ensureQuote(symbol: string, price: number, t: number) {
  if (!inSnapshot(symbol) && !liveQuotes[symbol])
    registerQuote(symbol, { price, prevClose: price, open: price, high: price, low: price, t });
}

/**
 * Today's gain per symbol. Shares held since the last close move from the
 * close; shares bought or sold today move from their trade price, so a
 * stock you just bought shows no gain until the price changes.
 */
function dayStats(trades: Trade[]) {
  const out = new Map<string, { change: number; base: number }>();
  const symbols = [...new Set(trades.map((t) => t.symbol))];
  // One start of day for all: a stock sold long ago can have an old price,
  // and by its dates that old sale would still count as today's.
  const dayStart = Math.max(...symbols.map((s) => getSymbolSeries(s, "1D")[0].t));
  for (const sym of symbols) {
    const day = getSymbolSeries(sym, "1D");
    const close = day[0].v;
    const price = day[day.length - 1].v;
    let before = 0;
    let change = 0;
    let base = 0;
    for (const t of trades) {
      if (t.symbol !== sym) continue;
      if (t.t <= dayStart) before += t.shares;
      else {
        change += t.shares * (price - t.price);
        base += t.shares * t.price;
      }
    }
    change += before * (price - close);
    base += before * close;
    out.set(sym, { change, base });
  }
  return out;
}

function holdingsOf(trades: Trade[]): Holding[] {
  const net = new Map<string, number>();
  for (const t of trades) net.set(t.symbol, (net.get(t.symbol) ?? 0) + t.shares);
  const day = dayStats(trades);
  return [...net]
    .filter(([, n]) => n > 1e-9)
    .map(([symbol, shares]) => ({
      symbol,
      shares: Math.round(shares * 1e6) / 1e6,
      name: nameOf(symbol),
      dayChange: day.get(symbol)?.change,
      dayBase: day.get(symbol)?.base,
    }));
}

/** Today's gain across every position, including ones sold out today. */
const dayChangeOf = (trades: Trade[]) => [...dayStats(trades).values()].reduce((a, d) => a + d.change, 0);

const cashAfter = (start: number, trades: Trade[]) => trades.reduce((c, t) => c - t.shares * t.price, start);

function tradeItem(t: Trade & { from?: string; movedTo?: string }, extra = ""): ActivityItem {
  const buy = t.shares > 0;
  const n = Math.abs(t.shares);
  // Shares that moved between a club and a member's own account: nothing was bought or sold.
  if (t.from || t.movedTo)
    return {
      kind: "move",
      title: t.from ? `${t.symbol} from ${t.from}` : `${t.symbol} moved to ${t.movedTo}`,
      // The club sees that a member moved stock, not how much.
      ...(t.from ? { detail: `${n} ${n === 1 ? "share" : "shares"} · ${day(t.t)}`, amount: usd.format(n * t.price) } : { detail: day(t.t) }),
    };
  const amount = n * t.price;
  return {
    kind: buy ? "buy" : "sell",
    title: `${buy ? "Bought" : "Sold"} ${t.symbol}`,
    detail: `${n} ${n === 1 ? "share" : "shares"} at ${usd.format(t.price)}${extra} · ${day(t.t)}`,
    amount: `${buy ? "−" : "+"}${usd.format(amount)}`,
  };
}

type Proposalish = TallyProposal & { action?: "Buy" | "Sell"; symbol?: string; shares?: number; needed: number };

/** Trade proposals of a club that have passed, filled when first seen passing. */
function passedTrades(list: Proposalish[], slug: string, members: number, myShare: number, data: LocalData, now: number) {
  const out: { id: string; trade: Trade; tally: string }[] = [];
  for (const p of list) {
    // Server clubs' trades come from the server, already filled.
    if (p.real || !p.action || !p.symbol || !p.shares) continue;
    const v = tally(p, { slug, members, now, mine: data.votes[p.id], myShare, canceledAt: data.canceled?.[p.id] });
    if (v.status !== "passed") continue;
    const t = data.executed[p.id] ?? v.decidedAt ?? now;
    const price = priceOf(p.symbol);
    out.push({ id: p.id, trade: { symbol: p.symbol, shares: p.action === "Buy" ? p.shares : -p.shares, price, t }, tally: `${v.yes}–${v.no}` });
  }
  return out;
}

export function computeBooks(data: LocalData, now: number) {
  // Your own account.
  const myTrades: (Trade & { from?: string })[] = data.trades.map((t) => {
    ensureQuote(t.symbol, t.price, t.at);
    return { symbol: t.symbol, shares: t.shares, price: t.price, t: t.at, from: t.from };
  });
  const meTrades = [...individualAccount.trades, ...myTrades];
  // Money in and out of your account that isn't a gain or loss: the code,
  // cash you put into clubs, and what came back when you left one.
  const requests = joinRequests(data, now);
  // Of what came back from a club, the part that was stock (listed on its own lines).
  const stockBack = (at: number, club: string) =>
    data.trades.reduce((v, t) => (t.from === club && t.at === at ? v + Math.round(t.shares * t.price * 100) / 100 : v), 0);
  // What you put into a club: when you made or joined it, then anything you added.
  const putIn = (club: string, first: number, at: number, adds: { amount: number; t: number }[] = []) =>
    [{ amount: first, t: at }, ...adds].filter((x) => x.amount > 0.004).map((x) => ({ amount: -x.amount, t: x.t, label: `For ${club}`, detail: "Set aside for trades" }));
  const deposits: { amount: number; t: number; label: string; detail: string; shown?: number }[] = [
    ...requests
      .filter((r) => r.state === "pending" && r.amount > 0)
      .map((r) => ({ amount: -r.amount, t: r.at, label: `Held for ${r.name}`, detail: "Join request" })),
    ...(data.redeemedAt ? [{ amount: PAPER_AMOUNT, t: data.redeemedAt, label: "Redeemed code", detail: "Paper money" }] : []),
    ...data.myClubs.flatMap((c) => putIn(c.name, (c.paidIn ?? 0) - (c.adds ?? []).reduce((v, a) => v + a.amount, 0), c.at, c.adds)),
    ...(data.withdrawals ?? []).map((w) => ({ amount: w.amount, shown: w.amount - stockBack(w.at, w.name), t: w.at, label: `Cash from ${w.name}`, detail: "Withdrawal" })),
    ...(data.payouts ?? []).flatMap((p) => [
      ...putIn(p.name, p.paidIn, p.joinedAt, p.adds),
      ...(p.amount ? [{ amount: p.amount, shown: p.amount - stockBack(p.at, p.name), t: p.at, label: `Cash from ${p.name}`, detail: "Left the club" }] : []),
    ]),
  ].sort((a, b) => a.t - b.t);
  const deposited = deposits.reduce((a, d) => a + d.amount, 0);
  const me: Book = {
    slug: "me",
    name: "Individual",
    members: ["You"],
    invited: [],
    start: individualAccount.start,
    account: { start: individualAccount.start, trades: meTrades, deposits: deposits.map(({ amount, t }) => ({ amount, t })) },
    holdings: holdingsOf(meTrades),
    cash: cashAfter(individualAccount.start + deposited, meTrades),
    activity: [
      ...[
        ...myTrades.map((t) => ({ t: t.t, item: tradeItem(t) })),
        ...deposits.map((d) => ({
          t: d.t,
          item: { kind: "deposit", title: d.label, detail: `${d.detail} · ${day(d.t)}`, amount: `${d.amount < 0 ? "−" : "+"}${usd.format(Math.abs(d.shown ?? d.amount))}` } as ActivityItem,
        })),
      ]
        .sort((a, b) => b.t - a.t)
        .map((x) => x.item),
      ...individualActivity,
    ],
    openVotes: 0,
    local: false,
    chat: false,
    share: 1,
    dayChange: dayChangeOf(meTrades),
    stakes: { You: 1 },
  };

  const passedIds: string[] = [];
  const club = (
    slug: string,
    name: string,
    members: string[],
    start: number,
    base: Trade[],
    baseActivity: ActivityItem[],
    samples: Proposalish[],
    local: boolean,
    code?: string,
    paidIn?: number,
    myShare?: number,
    added: { amount: number; t: number }[] = [],
    server?: MyClub["server"],
  ): Book => {
    const n = members.length;
    const extra = added.reduce((a, d) => a + d.amount, 0);
    const mine = data.proposals.filter((p) => p.club === slug);
    const all: Proposalish[] = [...mine, ...samples];
    // Fill passed trades in order; skip one the club can't cover by then
    // (two buys that each fit the cash, but not together).
    let cashLeft = cashAfter(start + extra, base);
    const held = new Map<string, number>();
    for (const t of base) held.set(t.symbol, (held.get(t.symbol) ?? 0) + t.shares);
    const share = myShare ?? (paidIn != null && start > 0 ? Math.min(1, paidIn / start) : 1 / n);
    const reserve = rulesOf(slug).reserve;
    const passed = passedTrades(all, slug, n, share, data, now)
      .sort((a, b) => a.trade.t - b.trade.t)
      .filter(({ trade }) => {
        const cost = trade.shares * trade.price;
        const have = held.get(trade.symbol) ?? 0;
        // Buys can't take club cash below the cash reserve.
        let value = cashLeft;
        for (const [sym, sh] of held) value += sh * priceOf(sym);
        const floor = cost > 0 ? reserve * value : 0;
        if (cost > cashLeft - floor + 1e-6 || have + trade.shares < -1e-9) return false;
        cashLeft -= cost;
        held.set(trade.symbol, have + trade.shares);
        return true;
      });
    passedIds.push(...passed.map((p) => p.id));
    const trades = [...base, ...passed.map((p) => p.trade).sort((a, b) => a.t - b.t)];
    const isOpen = (p: Proposalish) =>
      tally(p, { slug, members: n, now, mine: data.votes[p.id], myShare: share, canceledAt: data.canceled?.[p.id] }).status === "open";
    const open = all.filter(isOpen).length;
    return {
      slug,
      name,
      members,
      invited: data.invites[slug] ?? [],
      start,
      account: { start, trades, deposits: added },
      holdings: holdingsOf(trades),
      cash: cashAfter(start + extra, trades),
      activity: [
        ...passed
          .slice()
          .sort((a, b) => b.trade.t - a.trade.t)
          .map((p) => tradeItem(p.trade, ` · passed ${p.tally}`)),
        // A sample "voting open" line goes once that vote is decided.
        ...baseActivity.filter((a) => a.kind !== "vote" || all.some((p) => p.id === `${slug}-sample` && isOpen(p))),
      ],
      openVotes: open,
      local,
      code: code ?? slug.replace(/[^a-z]/g, "").slice(0, 6).toUpperCase(),
      chat: conversations.some((c) => c.id === slug) || !!server,
      dayChange: dayChangeOf(trades),
      share,
      paidIn,
      stakes: server?.stakes ?? Object.fromEntries(members.map((m) => [m, m === "You" ? share : n > 1 ? (1 - share) / (n - 1) : 0])),
    };
  };

  const samples = sampleClubs.map((c) =>
    club(c.slug, c.name, c.members, c.account.start, c.account.trades, c.activity, sampleVotes(c.slug), false),
  );
  const made = data.myClubs.map((c) => {
    const base = (c.trades ?? []).map((t) => {
      ensureQuote(t.symbol, t.price, t.at);
      return { symbol: t.symbol, shares: t.shares, price: t.price, t: t.at, movedTo: t.movedTo };
    });
    const activity: ActivityItem[] = [
      ...base.slice().reverse().map((t) => tradeItem(t)),
      { kind: "join", title: c.joinedFrom ? `You joined ${c.name}` : `You started ${c.name}`, detail: day(c.at) },
    ];
    return { ...club(c.slug, c.name, c.members, c.start, base, activity, [], true, c.code, c.paidIn, c.share, c.deposits ?? [], c.server), joinedAt: c.at, adds: c.adds, takenOut: (data.withdrawals ?? []).reduce((v, w) => (w.slug === c.slug && w.at >= c.at ? v + w.amount : v), 0) };
  });
  // A fresh account is in no clubs: sample clubs exist (other people's) but
  // you only see clubs you made or joined here. Kept for their chats/routes.
  void samples;
  return { me, clubs: made, left: [] as Book[], passedIds, requests };
}

export type Books = ReturnType<typeof computeBooks> & { get: (slug: string) => Book | undefined };

/** Every account's books, kept current as you trade, vote and join clubs. */
export function useBooks(): Books {
  const data = useLocalData();
  const now = useNow();
  // New prices from the server re-value everything.
  const prices = usePriceVersion();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const books = useMemo(() => computeBooks(data, now), [data, now, prices]);
  const fresh = books.passedIds.filter((id) => !data.executed[id]).join(",");
  useEffect(() => {
    if (fresh) markExecuted(fresh.split(","));
  }, [fresh]);
  // Settle join requests once members have decided.
  const settled = books.requests.filter((r) => !r.server && r.state !== "pending" && !r.status).map((r) => `${r.id}:${r.state}`).join(",");
  useEffect(() => {
    for (const key of settled ? settled.split(",") : []) {
      const [id, state] = key.split(":");
      const r = books.requests.find((x) => x.id === id);
      if (!r || !r.inv) continue;
      if (state === "declined") declineJoin(id);
      else {
        const at = Date.now();
        const value = inviteValue(r.inv);
        const { from, blurb, ...base } = r.inv;
        void from;
        void blurb;
        const club: MyClub = { ...base, at, paidIn: r.amount, share: r.amount / (value + r.amount), deposits: [{ amount: r.amount, t: at }] };
        approveJoin(id, club);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settled]);
  return { ...books, get: (slug) => (slug === "me" ? books.me : books.clubs.find((c) => c.slug === slug)) };
}

/** Value now and today's change of a book's holdings (cash doesn't move). */
export function bookValue(b: Book) {
  let value = 0;
  let change = 0;
  for (const h of b.holdings) value += quote(h).value;
  change = b.dayChange;
  const total = value + b.cash;
  return { value, change, total, pct: total - change ? (change / (total - change)) * 100 : 0, up: change >= 0 };
}

/**
 * Your part of a club's move since the last close. Money you added today only
 * counts what the club made after it went in.
 */
function myDayChange(c: Book, v: ReturnType<typeof bookValue>, dayStart: number) {
  const flows = (c.account.deposits ?? []).filter((d) => d.t > dayStart);
  const atOpen = v.total - v.change - flows.reduce((a, d) => a + d.amount, 0);
  let share = c.share;
  let mine = v.change * share;
  for (const a of (c.adds ?? []).filter((x) => x.t > dayStart).sort((x, y) => y.t - x.t)) {
    const before = a.worth > 0 ? Math.max(0, (share * (a.worth + a.amount) - a.amount) / a.worth) : 0;
    const madeByThen = a.worth - atOpen - flows.reduce((s, d) => (d.t < a.t ? s + d.amount : s), 0);
    if (a.worth > 0) mine -= (share - before) * madeByThen;
    share = before;
  }
  return mine;
}

/** Everything you have on Cactus: your own account plus your share of each club. */
export function totalsOf(books: Books) {
  const own = bookValue(books.me);
  const invested: TotalPart[] = [
    { key: "individual", label: "Individual", note: "Your own account", href: "/individual", value: own.value, change: own.change },
    ...books.clubs.map((c) => {
      const v = bookValue(c);
      const pct = Math.round(c.share * 100);
      // Joined since the last close: you bought in at today's value, so today's move before that isn't yours.
      const dayStart = getSymbolSeries("SPY", "1D")[0].t;
      const fresh = (c.joinedAt ?? 0) > dayStart;
      return { key: c.slug, label: c.name, note: `Your ${pct}% stake`, href: `/clubs/${c.slug}`, value: v.value * c.share, change: fresh ? 0 : myDayChange(c, v, dayStart) };
    }),
  ];
  const cash: TotalPart[] = [
    { key: "individual-cash", label: "Individual", note: "Buying power", href: "/individual", value: books.me.cash },
    ...books.clubs.map((c) => ({
      key: `${c.slug}-cash`,
      label: c.name,
      note: "Your cash to invest",
      href: `/clubs/${c.slug}`,
      value: c.cash * c.share,
    })),
    // Money held for a join request is still yours until it's approved.
    ...books.requests
      .filter((r) => r.state === "pending" && r.amount > 0)
      .map((r) => ({ key: `${r.id}-held`, label: r.name, note: "Held for join request", href: "/clubs", value: r.amount })),
  ];
  const sum = (xs: TotalPart[]) => xs.reduce((a, p) => a + p.value, 0);
  const investedTotal = sum(invested);
  const cashTotal = sum(cash);
  const value = investedTotal + cashTotal;
  const change = invested.reduce((a, p) => a + (p.change ?? 0), 0);
  const pct = value - change > 0 ? (change / (value - change)) * 100 : 0;
  return { value, change, pct, up: change >= 0, invested, investedTotal, cash, cashTotal };
}

export { majority };
