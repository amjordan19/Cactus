import { useEffect, useMemo } from "react";
import { findInCatalog } from "./catalog";
import { quote, type Holding } from "./holdings";
import { markExecuted, PAPER_AMOUNT, useLocalData, type LocalData } from "./local-store";
import { conversations, majority, sampleVotes } from "./sample-chats";
import { getSymbolSeries, inSnapshot, instruments, liveQuotes, registerQuote, type Account, type Trade } from "./sample-market";
import { clubs as sampleClubs, individualAccount, individualActivity, type ActivityItem, type TotalPart } from "./sample-portfolio";
import { othersVotes, useNow } from "./vote-sim";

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
};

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

function holdingsOf(trades: Trade[]): Holding[] {
  const net = new Map<string, number>();
  for (const t of trades) net.set(t.symbol, (net.get(t.symbol) ?? 0) + t.shares);
  return [...net]
    .filter(([, n]) => n > 1e-9)
    .map(([symbol, shares]) => ({ symbol, shares: Math.round(shares * 1e6) / 1e6, name: nameOf(symbol) }));
}

const cashAfter = (start: number, trades: Trade[]) => trades.reduce((c, t) => c - t.shares * t.price, start);

function tradeItem(t: Trade, who: string, extra = ""): ActivityItem {
  const buy = t.shares > 0;
  const n = Math.abs(t.shares);
  const amount = n * t.price;
  return {
    kind: buy ? "buy" : "sell",
    title: who ? `${who} ${buy ? "bought" : "sold"} ${t.symbol}` : `${buy ? "Bought" : "Sold"} ${t.symbol}`,
    detail: `${n} ${n === 1 ? "share" : "shares"} at ${usd.format(t.price)}${extra} · ${day(t.t)}`,
    amount: `${buy ? "−" : "+"}${usd.format(amount)}`,
  };
}

type Proposalish = { id: string; at?: number; action?: "Buy" | "Sell"; symbol?: string; shares?: number; yes: number; no: number; needed: number };

/** Trade proposals of a club that have passed, filled when first seen passing. */
function passedTrades(list: Proposalish[], members: number, data: LocalData, now: number) {
  const out: { id: string; trade: Trade; tally: string }[] = [];
  for (const p of list) {
    if (!p.action || !p.symbol || !p.shares) continue;
    const v = othersVotes(p, members, now, data.votes[p.id]);
    const yes = v.yes + (data.votes[p.id] === "yes" ? 1 : 0);
    const no = v.no + (data.votes[p.id] === "no" ? 1 : 0);
    if (yes < p.needed) continue;
    const t = data.executed[p.id] ?? now;
    const price = priceOf(p.symbol);
    out.push({ id: p.id, trade: { symbol: p.symbol, shares: p.action === "Buy" ? p.shares : -p.shares, price, t }, tally: `${yes}–${no}` });
  }
  return out;
}

export function computeBooks(data: LocalData, now: number) {
  // Your own account.
  const myTrades: Trade[] = data.trades.map((t) => {
    ensureQuote(t.symbol, t.price, t.at);
    return { symbol: t.symbol, shares: t.shares, price: t.price, t: t.at };
  });
  const meTrades = [...individualAccount.trades, ...myTrades];
  const deposits = data.redeemedAt ? [{ amount: PAPER_AMOUNT, t: data.redeemedAt }] : [];
  const deposited = deposits.reduce((a, d) => a + d.amount, 0);
  const me: Book = {
    slug: "me",
    name: "Individual",
    members: ["You"],
    invited: [],
    start: individualAccount.start,
    account: { start: individualAccount.start, trades: meTrades, deposits },
    holdings: holdingsOf(meTrades),
    cash: cashAfter(individualAccount.start + deposited, meTrades),
    activity: [
      ...myTrades.slice().reverse().map((t) => tradeItem(t, "")),
      ...deposits.map((d): ActivityItem => ({ kind: "deposit", title: "Redeemed code", detail: `Paper money · ${day(d.t)}`, amount: `+${usd.format(d.amount)}` })),
      ...individualActivity,
    ],
    openVotes: 0,
    local: false,
    chat: false,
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
  ): Book => {
    const n = members.length;
    const mine = data.proposals.filter((p) => p.club === slug);
    const all: Proposalish[] = [...mine, ...samples];
    // Fill passed trades in order; skip one the club can't cover by then
    // (two buys that each fit the cash, but not together).
    let cashLeft = cashAfter(start, base);
    const held = new Map<string, number>();
    for (const t of base) held.set(t.symbol, (held.get(t.symbol) ?? 0) + t.shares);
    const passed = passedTrades(all, n, data, now)
      .sort((a, b) => a.trade.t - b.trade.t)
      .filter(({ trade }) => {
        const cost = trade.shares * trade.price;
        const have = held.get(trade.symbol) ?? 0;
        if (cost > cashLeft + 1e-6 || have + trade.shares < -1e-9) return false;
        cashLeft -= cost;
        held.set(trade.symbol, have + trade.shares);
        return true;
      });
    passedIds.push(...passed.map((p) => p.id));
    const trades = [...base, ...passed.map((p) => p.trade).sort((a, b) => a.t - b.t)];
    const isOpen = (p: Proposalish) => {
      const v = othersVotes(p, n, now, data.votes[p.id]);
      const yes = v.yes + (data.votes[p.id] === "yes" ? 1 : 0);
      const no = v.no + (data.votes[p.id] === "no" ? 1 : 0);
      return yes < p.needed && no <= n - p.needed;
    };
    const open = all.filter(isOpen).length;
    return {
      slug,
      name,
      members,
      invited: data.invites[slug] ?? [],
      start,
      account: { start, trades },
      holdings: holdingsOf(trades),
      cash: cashAfter(start, trades),
      activity: [
        ...passed
          .slice()
          .sort((a, b) => b.trade.t - a.trade.t)
          .map((p) => tradeItem(p.trade, "Club", ` · passed ${p.tally}`)),
        // A sample "voting open" line goes once that vote is decided.
        ...baseActivity.filter((a) => a.kind !== "vote" || all.some((p) => p.id === `${slug}-sample` && isOpen(p))),
      ],
      openVotes: open,
      local,
      code: code ?? slug.replace(/[^a-z]/g, "").slice(0, 6).toUpperCase(),
      chat: conversations.some((c) => c.id === slug),
    };
  };

  const samples = sampleClubs.map((c) =>
    club(c.slug, c.name, c.members, c.account.start, c.account.trades, c.activity, sampleVotes(c.slug), false),
  );
  const made = data.myClubs.map((c) => {
    const base = (c.trades ?? []).map((t) => {
      ensureQuote(t.symbol, t.price, t.at);
      return { symbol: t.symbol, shares: t.shares, price: t.price, t: t.at };
    });
    const activity: ActivityItem[] = [
      ...base.slice().reverse().map((t) => tradeItem(t, "Club")),
      { kind: "join", title: c.joinedFrom ? `You joined ${c.name}` : `You started ${c.name}`, detail: day(c.at) },
    ];
    return club(c.slug, c.name, c.members, c.start, base, activity, [], true, c.code);
  });
  // A fresh account is in no clubs: sample clubs exist (other people's) but
  // you only see clubs you made or joined here. Kept for their chats/routes.
  void samples;
  return { me, clubs: made, left: [] as Book[], passedIds };
}

export type Books = ReturnType<typeof computeBooks> & { get: (slug: string) => Book | undefined };

/** Every account's books, kept current as you trade, vote and join clubs. */
export function useBooks(): Books {
  const data = useLocalData();
  const now = useNow();
  const books = useMemo(() => computeBooks(data, now), [data, now]);
  const fresh = books.passedIds.filter((id) => !data.executed[id]).join(",");
  useEffect(() => {
    if (fresh) markExecuted(fresh.split(","));
  }, [fresh]);
  return { ...books, get: (slug) => (slug === "me" ? books.me : books.clubs.find((c) => c.slug === slug)) };
}

/** Value now and today's change of a book's holdings (cash doesn't move). */
export function bookValue(b: Book) {
  let value = 0;
  let change = 0;
  for (const h of b.holdings) {
    const q = quote(h);
    value += q.value;
    change += q.dayChange;
  }
  const total = value + b.cash;
  return { value, change, total, pct: total - change ? (change / (total - change)) * 100 : 0, up: change >= 0 };
}

/** Everything you have on Cactus: your own account plus your even share of each club. */
export function totalsOf(books: Books) {
  const own = bookValue(books.me);
  const invested: TotalPart[] = [
    { key: "individual", label: "Individual", note: "Your own account", href: "/individual", value: own.value, change: own.change },
    ...books.clubs.map((c) => {
      const v = bookValue(c);
      const n = c.members.length;
      return { key: c.slug, label: c.name, note: `Your 1/${n} share`, href: `/clubs/${c.slug}`, value: v.value / n, change: v.change / n };
    }),
  ];
  const cash: TotalPart[] = [
    { key: "individual-cash", label: "Individual", note: "Buying power", href: "/individual", value: books.me.cash },
    ...books.clubs.map((c) => ({
      key: `${c.slug}-cash`,
      label: c.name,
      note: `Your 1/${c.members.length} of club cash`,
      href: `/clubs/${c.slug}`,
      value: c.cash / c.members.length,
    })),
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
