import { getSeries, gaussian, mulberry32 } from "./sample-market";

/**
 * Sample account details shown around the portfolios: cash, a watchlist,
 * recent activity and a club with a proposal. Everything here is made up
 * and is replaced once accounts, clubs and voting are built.
 */

export const PAPER_START = 10_000;

/** Price SPY was bought at: the close about two weeks ago. */
const month = getSeries("1M");
const spyBuy = month[Math.max(0, month.length - 11)];
export const spyCost = spyBuy.v;

export const individualCash = PAPER_START - spyCost;
export const clubCash = 25_000 - spyCost;

export type WatchItem = {
  symbol: string;
  name: string;
  price: number;
  changePct: number;
  spark: number[];
};

function walk(seed: number, last: number, changePct: number): number[] {
  const rand = mulberry32(seed);
  const n = 26;
  const open = last / (1 + changePct / 100);
  const w = [0];
  for (let i = 0; i < n; i++) w.push(w[i] + gaussian(rand) * 0.0025);
  const drift = Math.log(last / open);
  return w.map((x, i) => open * Math.exp(x - (i / n) * w[n] + (i / n) * drift));
}

const watchBase: [string, string, number, number][] = [
  ["QQQ", "Invesco QQQ Trust", 618.42, 0.48],
  ["AAPL", "Apple", 281.16, -0.62],
  ["MSFT", "Microsoft", 512.9, 0.31],
  ["NVDA", "NVIDIA", 186.34, 1.87],
  ["VTI", "Vanguard Total Stock Market ETF", 334.75, -0.09],
];

export const watchlist: WatchItem[] = watchBase.map(([symbol, name, price, changePct], i) => ({
  symbol,
  name,
  price,
  changePct,
  spark: walk(101 + i * 17, price, changePct),
}));

export type ActivityItem = {
  kind: "buy" | "sell" | "deposit" | "vote" | "join";
  title: string;
  detail: string;
  amount?: string;
};

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const day = (t: number) =>
  new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/New_York" });

export const individualActivity: ActivityItem[] = [
  { kind: "buy", title: "Bought SPY", detail: `1 share at ${usd.format(spyCost)} · ${day(spyBuy.t)}`, amount: `−${usd.format(spyCost)}` },
  { kind: "deposit", title: "Paper account opened", detail: `Starting balance · ${day(spyBuy.t - 86_400_000)}`, amount: `+${usd.format(PAPER_START)}` },
];

export const clubActivity: ActivityItem[] = [
  { kind: "buy", title: "Club bought SPY", detail: `1 share at ${usd.format(spyCost)} · passed 4–1 · ${day(spyBuy.t)}`, amount: `−${usd.format(spyCost)}` },
  { kind: "vote", title: "Sam proposed buying QQQ", detail: "2 shares · voting open" },
  { kind: "join", title: "Priya joined the club", detail: day(spyBuy.t - 3 * 86_400_000) },
];

export const club = {
  name: "Weekend Ledger",
  members: ["You", "Sam", "Priya", "Alex", "Jordan"],
};

export const openProposal = {
  action: "Buy" as const,
  symbol: "QQQ",
  shares: 2,
  price: 618.42,
  proposer: "Sam",
  note: "Add some tech exposure alongside SPY.",
  yes: 2,
  no: 1,
  needed: 3,
  closesIn: "Closes in 5h",
};
