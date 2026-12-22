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
  kind: "buy" | "sell" | "deposit" | "vote" | "join";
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
    slug: "thursday-night-money",
    name: "Thursday Night Money",
    members: ["You", "Dani", "Tess", "big mike", "June"],
    ...clubBooks(25_000, [{ symbol: "SPY", shares: 1, price: spyCost, t: spyBuy.t }]),
    proposal: {
      action: "Buy",
      symbol: "QQQ",
      shares: 2,
      price: 618.42,
      proposer: "Dani",
      note: "A bit more tech than SPY gives us. Small on purpose.",
      yes: 2,
      no: 1,
      needed: 3,
      closesIn: "Closes in 5h",
    },
    activity: [
      { kind: "buy", title: "Club bought SPY", detail: `1 share at ${usd.format(spyCost)} · passed 4–1 · ${day(spyBuy.t)}`, amount: `−${usd.format(spyCost)}` },
      { kind: "vote", title: "Dani proposed buying QQQ", detail: "2 shares · voting open" },
      { kind: "join", title: "Tess joined the club", detail: day(spyBuy.t - 3 * 86_400_000) },
    ],
    chat: [
      { type: "event", kind: "join", text: "Tess joined the club", time: "Nov 21" },
      { type: "msg", from: "Tess", text: "ok I'm in. what are we not allowed to buy", time: "Nov 21" },
      { type: "msg", from: "big mike", text: "nothing. democracy", time: "Nov 21" },
      { type: "event", kind: "passed", text: "Buy 1 SPY passed 4–1", time: "Nov 25" },
      { type: "event", kind: "buy", text: `Club bought 1 SPY at ${usd.format(spyCost)}`, time: "Nov 25" },
      { type: "msg", from: "Dani", text: "One thing in the club and it's the whole market. Can we do some QQQ?", time: "9:12 AM" },
      { type: "proposal", time: "9:14 AM" },
      { type: "event", kind: "vote", text: "Dani and Tess voted yes · June voted no", time: "10:02 AM" },
      { type: "msg", from: "June", text: "It's mostly the same companies we already own though", time: "10:05 AM" },
      { type: "msg", from: "Tess", text: "she's right but I already voted", time: "10:06 AM" },
      { type: "msg", from: "big mike", text: "you can change it", time: "10:11 AM" },
      { type: "msg", from: "You", text: "I'm still thinking. Closes tonight right?", time: "10:20 AM" },
    ],
  },
  {
    slug: "second-opinion",
    name: "Second Opinion",
    members: ["You", "Hannah", "Kofi"],
    ...clubBooks(5_000, [{ symbol: "QQQ", shares: 3, price: qqqBuy.v, t: qqqBuy.t }]),
    activity: [
      { kind: "buy", title: "Club bought QQQ", detail: `3 shares at ${usd.format(qqqBuy.v)} · passed 3–0 · ${day(qqqBuy.t)}`, amount: `−${usd.format(3 * qqqBuy.v)}` },
      { kind: "join", title: "Kofi joined the club", detail: day(qqqBuy.t - 2 * 86_400_000) },
    ],
    chat: [
      { type: "event", kind: "join", text: "Kofi joined the club", time: "Nov 24" },
      { type: "msg", from: "Hannah", text: "3 shares of QQQ fits what we have. Any reason not to?", time: "Nov 25" },
      { type: "msg", from: "Kofi", text: "several, but none good enough", time: "Nov 25" },
      { type: "event", kind: "passed", text: "Buy 3 QQQ passed 3–0", time: "Nov 26" },
      { type: "event", kind: "buy", text: `Club bought 3 QQQ at ${usd.format(qqqBuy.v)}`, time: "Nov 26" },
      { type: "msg", from: "Hannah", text: "Can votes stay open an hour? I missed the last one by four minutes", time: "2:05 PM" },
      { type: "proposal", time: "2:06 PM", ref: "second-opinion-setting" },
    ],
  },
  {
    slug: "slow-and-steady",
    name: "Slow & Steady",
    members: ["You", "Walt", "Lou", "Sophie", "Carmen", "Ruben", "marcus t."],
    ...clubBooks(18_000, [
      { symbol: "VTI", shares: 6, price: vtiBuy.v, t: vtiBuy.t },
      { symbol: "SPY", shares: 2, price: spyCost, t: spyBuy.t },
    ]),
    activity: [
      { kind: "buy", title: "Club bought VTI", detail: `6 shares at ${usd.format(vtiBuy.v)} · passed 5–2 · ${day(vtiBuy.t)}`, amount: `−${usd.format(6 * vtiBuy.v)}` },
      { kind: "buy", title: "Club bought SPY", detail: `2 shares at ${usd.format(spyCost)} · passed 6–1 · ${day(spyBuy.t)}`, amount: `−${usd.format(2 * spyCost)}` },
    ],
    chat: [
      { type: "msg", from: "Walt", text: "I'd start with VTI and then go fishing.", time: "Nov 18" },
      { type: "event", kind: "passed", text: "Buy 6 VTI passed 5–2", time: "Nov 20" },
      { type: "event", kind: "buy", text: `Club bought 6 VTI at ${usd.format(vtiBuy.v)}`, time: "Nov 20" },
      { type: "msg", from: "Sophie", text: "just got off shift, what did we buy", time: "Nov 20" },
      { type: "msg", from: "Lou", text: "Everything, technically.", time: "Nov 20" },
      { type: "event", kind: "passed", text: "Buy 2 SPY passed 6–1", time: "Nov 25" },
      { type: "event", kind: "buy", text: `Club bought 2 SPY at ${usd.format(spyCost)}`, time: "Nov 25" },
      { type: "msg", from: "Carmen", text: "Who voted no? I'm not mad", time: "Nov 25" },
      { type: "msg", from: "marcus t.", text: "Me. It's always me.", time: "Nov 25" },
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
