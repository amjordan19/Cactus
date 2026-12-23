import { getAccountSeries, getPortfolioSeries, getSymbolSeries, instruments, type Account, type Trade } from "./sample-market";
import { holding, individualHoldings, type Holding } from "./holdings";

/**
 * Sample account details shown around the portfolios: cash, a watchlist,
 * recent activity and a club with a proposal. Everything here is made up
 * and is replaced once accounts, clubs and voting are built.
 */

export const PAPER_START = 10_000;

/** Price SPY was bought at: the close about two weeks ago. */
const month = getSymbolSeries("SPY", "1M");
const spyBuy = month[Math.max(0, month.length - 11)];
export const spyCost = spyBuy.v;

/** Your own account starts empty: you get paper money by redeeming a code. */
export const individualCash = 0;

export const individualAccount: Account = { start: 0, trades: [] };

export type WatchItem = {
  symbol: string;
  name: string;
  price: number;
  changePct: number;
  spark: number[];
};

/** Watchlist rows, from the same sample series the charts and stock pages use. */
export const watchlist: WatchItem[] = ["QQQ", "AAPL", "MSFT", "NVDA", "VTI"].map((symbol) => {
  const d = getSymbolSeries(symbol, "1D");
  const price = d[d.length - 1].v;
  return {
    symbol,
    name: instruments[symbol].name,
    price,
    changePct: ((price - d[0].v) / d[0].v) * 100,
    spark: d.filter((_, i) => i % 2 === 0).map((p) => p.v),
  };
});

export type ActivityItem = {
  kind: "buy" | "sell" | "move" | "deposit" | "vote" | "join";
  title: string;
  detail: string;
  amount?: string;
};

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const day = (t: number) =>
  new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/New_York" });

export const individualActivity: ActivityItem[] = [];

export type Proposal = {
  action: "Buy" | "Sell";
  symbol: string;
  shares: number;
  price: number;
  proposer: string;
  note: string;
  yes: number;
  no: number;
  needed: number;
  closesIn: string;
};

export type Club = {
  slug: string;
  name: string;
  members: string[];
  holdings: Holding[];
  cash: number;
  /** Cash the club started with and its trades, for the chart. */
  account: Account;
  proposal?: Proposal;
  activity: ActivityItem[];
  chat: ChatItem[];
};

/** A line in a club's chat: a member's message or something the club did. */
export type ChatItem =
  | { type: "msg"; from: string; text: string; time: string }
  | { type: "proposal"; time: string; ref?: string }
  | { type: "post"; from: string; postId: string; text?: string; time: string }
  | { type: "event"; kind: "buy" | "join" | "passed" | "vote"; text: string; time: string };

/** Close about `n` trading days ago for a symbol: the sample buy price. */
function boughtAt(symbol: string, n: number) {
  const m = getSymbolSeries(symbol, "1M");
  return m[Math.max(0, m.length - 1 - n)];
}

const qqqBuy = boughtAt("QQQ", 14);
const vtiBuy = boughtAt("VTI", 18);

/** Holdings, cash left and history for a club that started with `start`. */
function clubBooks(start: number, trades: Trade[]) {
  const holdings = trades.map((t) => holding(t.symbol, t.shares));
  const cash = trades.reduce((c, t) => c - t.shares * t.price, start);
  return { holdings, cash, account: { start, trades } };
}

export const clubs: Club[] = [
  {
    slug: "weekend-ledger",
    name: "Weekend Ledger",
    members: ["You", "Sam", "Priya", "Alex", "Jordan"],
    ...clubBooks(25_000, [{ symbol: "SPY", shares: 1, price: spyCost, t: spyBuy.t }]),
    proposal: {
      action: "Buy",
      symbol: "QQQ",
      shares: 2,
      price: 618.42,
      proposer: "Sam",
      note: "Add some tech exposure alongside SPY.",
      yes: 2,
      no: 1,
      needed: 3,
      closesIn: "Closes in 5h",
    },
    activity: [
      { kind: "buy", title: "Bought SPY", detail: `1 share at ${usd.format(spyCost)} · passed 4–1 · ${day(spyBuy.t)}`, amount: `−${usd.format(spyCost)}` },
      { kind: "vote", title: "Sam proposed buying QQQ", detail: "2 shares · voting open" },
      { kind: "join", title: "Priya joined the club", detail: day(spyBuy.t - 3 * 86_400_000) },
    ],
    chat: [
      { type: "event", kind: "join", text: "Priya joined the club", time: "Nov 21" },
      { type: "msg", from: "Priya", text: "Hey all! Excited to be in.", time: "Nov 21" },
      { type: "event", kind: "passed", text: "Buy 1 SPY passed 4–1", time: "Nov 25" },
      { type: "event", kind: "buy", text: `Vote passed: bought 1 SPY at ${usd.format(spyCost)}`, time: "Nov 25" },
      { type: "msg", from: "Alex", text: "Nice, we're officially invested 🎉", time: "Nov 25" },
      { type: "msg", from: "Sam", text: "I think we're too concentrated in SPY. Proposing some QQQ for tech.", time: "9:12 AM" },
      { type: "proposal", time: "9:14 AM" },
      { type: "event", kind: "vote", text: "Sam and Priya voted yes · Jordan voted no", time: "10:02 AM" },
      { type: "msg", from: "Jordan", text: "I'd rather wait for a dip, but I'm fine either way.", time: "10:05 AM" },
      { type: "msg", from: "You", text: "Leaning yes. Tech is a small slice of what we own right now.", time: "10:20 AM" },
    ],
  },
  {
    slug: "dorm-room-fund",
    name: "Dorm Room Fund",
    members: ["You", "Maya", "Leo"],
    ...clubBooks(5_000, [{ symbol: "QQQ", shares: 3, price: qqqBuy.v, t: qqqBuy.t }]),
    activity: [
      { kind: "buy", title: "Bought QQQ", detail: `3 shares at ${usd.format(qqqBuy.v)} · passed 3–0 · ${day(qqqBuy.t)}`, amount: `−${usd.format(3 * qqqBuy.v)}` },
      { kind: "join", title: "Leo joined the club", detail: day(qqqBuy.t - 2 * 86_400_000) },
    ],
    chat: [
      { type: "event", kind: "join", text: "Leo joined the club", time: "Nov 24" },
      { type: "msg", from: "Maya", text: "Let's start with QQQ? 3 shares fits the budget.", time: "Nov 25" },
      { type: "event", kind: "passed", text: "Buy 3 QQQ passed 3–0", time: "Nov 26" },
      { type: "event", kind: "buy", text: `Vote passed: bought 3 QQQ at ${usd.format(qqqBuy.v)}`, time: "Nov 26" },
      { type: "msg", from: "Leo", text: "Up already 👀", time: "Today" },
      { type: "msg", from: "You", text: "Don't jinx it", time: "Today" },
      { type: "msg", from: "Maya", text: "Can we make votes last an hour? 30 min is too short when we're in class", time: "2:05 PM" },
      { type: "proposal", time: "2:06 PM", ref: "dorm-room-fund-setting" },
    ],
  },
  {
    slug: "sunday-brunch",
    name: "Sunday Brunch Investors",
    members: ["You", "Nina", "Omar", "Grace", "Theo", "Ivy", "Marcus"],
    ...clubBooks(18_000, [
      { symbol: "VTI", shares: 6, price: vtiBuy.v, t: vtiBuy.t },
      { symbol: "SPY", shares: 2, price: spyCost, t: spyBuy.t },
    ]),
    activity: [
      { kind: "buy", title: "Bought VTI", detail: `6 shares at ${usd.format(vtiBuy.v)} · passed 5–2 · ${day(vtiBuy.t)}`, amount: `−${usd.format(6 * vtiBuy.v)}` },
      { kind: "buy", title: "Bought SPY", detail: `2 shares at ${usd.format(spyCost)} · passed 6–1 · ${day(spyBuy.t)}`, amount: `−${usd.format(2 * spyCost)}` },
    ],
    chat: [
      { type: "msg", from: "Omar", text: "VTI over SPY for us. Broader and just as cheap.", time: "Nov 18" },
      { type: "event", kind: "passed", text: "Buy 6 VTI passed 5–2", time: "Nov 20" },
      { type: "event", kind: "buy", text: `Vote passed: bought 6 VTI at ${usd.format(vtiBuy.v)}`, time: "Nov 20" },
      { type: "msg", from: "Grace", text: "Can we still add a little SPY too?", time: "Nov 24" },
      { type: "event", kind: "passed", text: "Buy 2 SPY passed 6–1", time: "Nov 25" },
      { type: "event", kind: "buy", text: `Vote passed: bought 2 SPY at ${usd.format(spyCost)}`, time: "Nov 25" },
      { type: "msg", from: "Nina", text: "See everyone Sunday ☕️", time: "Yesterday" },
    ],
  },
];

export function getClub(slug: string) {
  return clubs.find((c) => c.slug === slug);
}

/** Today's value, change and a small sparkline for a club. */
export function clubSummary(c: Pick<Club, "holdings" | "cash"> & { dayChange?: number; account?: Account }) {
  // The mini chart is the club's whole value today (cash plus holdings, from
  // when each was bought), the same line as the club's own chart.
  // Money put in during the day is left out of the shape, so a new member's
  // buy-in doesn't look like a jump in value.
  const series = c.account ? getAccountSeries(c.account, "1D") : null;
  const added = series?.at(-1)?.f ?? 0;
  const accountSpark = series ? series.filter((_, i) => i % 2 === 0 || i === series.length - 1).map((p) => p.v - (p.f ?? 0) + added) : null;
  if (!c.holdings.length)
    return { value: 0, change: 0, pct: 0, total: c.cash, totalPct: 0, up: true, spark: accountSpark ?? [c.cash, c.cash] };
  const day = getPortfolioSeries(c.holdings, "1D");
  const value = day[day.length - 1].v;
  const prev = day[0].v;
  const total = value + c.cash;
  // Today's gain; a book passes its own, which counts today's trades from their price.
  const change = c.dayChange ?? value - prev;
  // With the club's own history, the tile's % is the same move its line
  // shows (and the club page's chart): market moves only, nothing put in.
  const lineChange = series ? series.at(-1)!.v - series.at(-1)!.f! - (series[0].v - series[0].f!) : change;
  return {
    value,
    change,
    pct: value - change > 0 ? (change / (value - change)) * 100 : 0,
    /** Investments plus cash: what the club chart shows. */
    total,
    totalPct: total - lineChange > 0 ? (lineChange / (total - lineChange)) * 100 : 0,
    up: lineChange >= 0,
    spark: accountSpark ?? day.filter((_, i) => i % 2 === 0).map((p) => p.v),
  };
}

/** One line of the combined total: your own account or your share of a club. */
export type TotalPart = {
  key: string;
  label: string;
  note: string;
  href: string;
  value: number;
  change?: number;
};

/**
 * Everything you have on Cactus: your own account and an equal share of each
 * club you're in (split by members). Investments and cash are listed apart.
 * Cash doesn't move, so today's change comes from investments only.
 */
export function combinedTotal() {
  const own = getPortfolioSeries(individualHoldings, "1D");
  const ownNow = own[own.length - 1].v;
  const invested: TotalPart[] = [
    {
      key: "individual",
      label: "Individual",
      note: "Your own account",
      href: "/individual",
      value: ownNow,
      change: ownNow - own[0].v,
    },
    ...clubs.map((c) => {
      const s = clubSummary(c);
      const n = c.members.length;
      return {
        key: c.slug,
        label: c.name,
        note: `Your 1/${n} share`,
        href: `/clubs/${c.slug}`,
        value: s.value / n,
        change: s.change / n,
      };
    }),
  ];
  const cash: TotalPart[] = [
    { key: "individual-cash", label: "Individual", note: "Buying power", href: "/individual", value: individualCash },
    ...clubs.map((c) => ({
      key: `${c.slug}-cash`,
      label: c.name,
      note: "Your cash to invest",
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
