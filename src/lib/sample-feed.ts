import { getSymbolSeries } from "./sample-market";

/** Sample posts for the Feed until real posting exists. */
export type FeedPost = {
  id: string;
  author: string;
  handle: string;
  time: string;
  /** Plain text; $TICKER tags are highlighted when shown. */
  text: string;
  club?: string;
  trade?: { action: "Bought" | "Sold"; symbol: string; shares: number };
  likes: number;
  comments: number;
  /** A few sample replies shown when comments are opened. */
  replies?: { author: string; text: string; time: string }[];
};

export const feed: FeedPost[] = [
  {
    id: "1",
    author: "Sam Carter",
    handle: "sam",
    time: "12m",
    club: "Weekend Ledger",
    text: "Proposed adding $QQQ next to our $SPY. We're heavy on the broad market and light on tech. Vote's open till tonight.",
    likes: 8,
    comments: 2,
    replies: [
      { author: "Maya Lin", text: "Voted yes. Makes sense to balance it out.", time: "8m" },
      { author: "Leo Park", text: "How much of the cash would it use?", time: "5m" },
    ],
  },
  {
    id: "2",
    author: "Maya Lin",
    handle: "maya",
    time: "1h",
    club: "Dorm Room Fund",
    trade: { action: "Bought", symbol: "QQQ", shares: 3 },
    text: "Our first trade went through 3–0. Starting small with $QQQ.",
    likes: 14,
    comments: 1,
    replies: [{ author: "Omar Haddad", text: "Nice start 🎉", time: "50m" }],
  },
  {
    id: "3",
    author: "Omar Haddad",
    handle: "omar",
    time: "3h",
    text: "Unpopular opinion: $VTI beats $SPY for a club that just wants to hold. You get small caps too and the fee is basically the same.",
    likes: 21,
    comments: 2,
    replies: [
      { author: "Sam Carter", text: "Fair, but SPY is easier to explain to new members.", time: "2h" },
      { author: "Priya Shah", text: "Didn't know VTI included small caps.", time: "1h" },
    ],
  },
  {
    id: "4",
    author: "Priya Shah",
    handle: "priya",
    time: "Yesterday",
    trade: { action: "Bought", symbol: "SPY", shares: 1 },
    text: "Opened my individual account with one share of $SPY. Keeping it simple while I learn.",
    likes: 9,
    comments: 0,
  },
];

/** Price at the end of today and a small line for a shared trade's stock. */
export function tradeQuote(symbol: string) {
  const d = getSymbolSeries(symbol, "1D");
  const last = d[d.length - 1].v;
  const pct = ((last - d[0].v) / d[0].v) * 100;
  return { price: last, pct, up: pct >= 0, spark: d.filter((_, i) => i % 2 === 0).map((p) => p.v) };
}
