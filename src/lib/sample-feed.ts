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
  /** A shared news story (see sample-news). */
  newsId?: string;
  /** A shared story copied into the post (your own shares). */
  news?: import("./sample-news").NewsItem;
  /** A stock card attached to the post. */
  stock?: string;
  /** The author's take on the stock, when they picked one. */
  sentiment?: Sentiment;
  likes: number;
  reposts: number;
  comments: number;
  /** A few sample replies shown when comments are opened. */
  replies?: SampleReply[];
};

/** Bullish, bearish or neutral on the post's stock. */
export type Sentiment = "bull" | "bear" | "neutral";

/** Hours since a sample post was made, from its time label ("4m", "3h", "Yesterday", "2d"). */
export function ageHours(time: string) {
  const n = parseFloat(time);
  if (time.endsWith("m")) return n / 60;
  if (time.endsWith("h")) return n;
  if (time.endsWith("d")) return n * 24;
  if (time === "Yesterday") return 24;
  return 0;
}

/**
 * How a stock has moved since a post about it: the price then and now, and a
 * line around it with the post's moment marked. `at` (a timestamp) is used
 * for your own posts; sample posts give their age in hours. Sample history,
 * so the path is approximate.
 */
export function sincePosted(symbol: string, hours: number, at?: number) {
  const day = getSymbolSeries(symbol, "1D");
  const age = at !== undefined ? (day[day.length - 1].t - at) / 3_600_000 : hours;
  const s = age <= 6 ? day : getSymbolSeries(symbol, age <= 24 * 5 ? "1W" : "1M");
  const end = s[s.length - 1];
  const from = at ?? end.t - hours * 3_600_000;
  let mark = s.findIndex((p) => p.t >= from);
  if (mark < 0) mark = s.length - 1;
  const then = s[mark].v;
  const pct = ((end.v - then) / then) * 100;
  return { pct, up: pct >= 0, points: s.map((p) => p.v), mark, then, price: end.v, fresh: mark >= s.length - 2 };
}

/** A sample comment, which can have replies of its own. */
export type SampleReply = { author: string; text: string; time: string; likes?: number; replies?: SampleReply[] };

export const feed: FeedPost[] = [
  {
    id: "5",
    sentiment: "bull",
    author: "Leo Park",
    handle: "leo",
    time: "4m",
    newsId: "n1",
    text: "$NVDA keeps doing this. Anyone in a club that holds it?",
    likes: 12,
    reposts: 2,
    comments: 1,
    replies: [{ author: "Maya Lin", text: "We're thinking about it. Proposal coming soon.", time: "2m" }],
  },
  {
    id: "1",
    sentiment: "bull",
    author: "Sam Carter",
    handle: "sam",
    time: "12m",
    club: "Weekend Ledger",
    text: "Proposed adding $QQQ next to our $SPY. We're heavy on the broad market and light on tech. Vote's open till tonight.",
    likes: 8,
    reposts: 1,
    comments: 2,
    replies: [
      { author: "Maya Lin", text: "Voted yes. Makes sense to balance it out.", time: "8m" },
      {
        author: "Leo Park",
        text: "How much of the cash would it use?",
        time: "5m",
        likes: 2,
        replies: [
          {
            author: "Sam Carter",
            text: "About 30%. We'd still have room for one more buy this month.",
            time: "4m",
            likes: 3,
            replies: [{ author: "Leo Park", text: "Works for me. Voting yes.", time: "3m", likes: 1 }],
          },
        ],
      },
    ],
  },
  {
    id: "2",
    sentiment: "bull",
    author: "Maya Lin",
    handle: "maya",
    time: "1h",
    club: "Dorm Room Fund",
    trade: { action: "Bought", symbol: "QQQ", shares: 3 },
    text: "Our first trade went through 3–0. Starting small with $QQQ.",
    likes: 14,
    reposts: 3,
    comments: 1,
    replies: [{ author: "Omar Haddad", text: "Nice start 🎉", time: "50m" }],
  },
  {
    id: "3",
    sentiment: "bull",
    author: "Omar Haddad",
    handle: "omar",
    time: "3h",
    text: "Unpopular opinion: $VTI beats $SPY for a club that just wants to hold. You get small caps too and the fee is basically the same.",
    likes: 21,
    reposts: 6,
    comments: 2,
    replies: [
      {
        author: "Sam Carter",
        text: "Fair, but SPY is easier to explain to new members.",
        time: "2h",
        likes: 5,
        replies: [
          { author: "Omar Haddad", text: "True. Everyone has heard of the S&P 500.", time: "2h", likes: 2 },
          { author: "Nina Brooks", text: "Our club started with $SPY for exactly that reason.", time: "1h" },
        ],
      },
      { author: "Priya Shah", text: "Didn't know VTI included small caps.", time: "1h" },
    ],
  },
  {
    id: "6",
    sentiment: "neutral",
    author: "Nina Brooks",
    handle: "nina",
    time: "5h",
    text: "Watching $AAPL and $MSFT into earnings. Which one would your club rather hold for a year?",
    likes: 17,
    reposts: 4,
    comments: 2,
    replies: [
      {
        author: "Omar Haddad",
        text: "$MSFT. Cloud is steadier.",
        time: "4h",
        likes: 4,
        replies: [{ author: "Nina Brooks", text: "Agreed, and the dividend helps.", time: "3h" }],
      },
      { author: "Leo Park", text: "AAPL for us, members actually use the products 😅", time: "4h" },
    ],
  },
  {
    id: "4",
    sentiment: "bull",
    author: "Priya Shah",
    handle: "priya",
    time: "Yesterday",
    trade: { action: "Bought", symbol: "SPY", shares: 1 },
    text: "Opened my individual account with one share of $SPY. Keeping it simple while I learn.",
    likes: 9,
    reposts: 0,
    comments: 0,
  },
  {
    id: "7",
    sentiment: "bear",
    author: "Jordan Reyes",
    handle: "jordan",
    time: "Yesterday",
    text: "$NVDA down again today. Waiting for a better entry before I pitch it to the club.",
    likes: 11,
    reposts: 1,
    comments: 1,
    replies: [{ author: "Sam Carter", text: "Same. Watching $AMD too.", time: "20h" }],
  },
  {
    id: "8",
    sentiment: "bull",
    author: "Grace Kim",
    handle: "grace",
    time: "Yesterday",
    club: "Sunday Brunch Investors",
    text: "Brunch club is thinking $SCHD for some steady dividends. Any $VTI fans want to argue?",
    likes: 7,
    reposts: 0,
    comments: 0,
  },
  {
    id: "9",
    sentiment: "neutral",
    author: "Alex Rivera",
    handle: "alex",
    time: "2d",
    text: "Paper trading $TSLA is the only way I can stomach $TSLA.",
    likes: 22,
    reposts: 4,
    comments: 0,
  },
  {
    id: "10",
    sentiment: "bull",
    author: "Theo Grant",
    handle: "theo",
    time: "2d",
    trade: { action: "Bought", symbol: "MSFT", shares: 2 },
    text: "Added two $MSFT. Boring on purpose.",
    likes: 5,
    reposts: 0,
    comments: 0,
  },
  {
    id: "11",
    sentiment: "bull",
    author: "Ivy Chen",
    handle: "ivy",
    time: "3d",
    text: "Banks held up better than tech this week. $JPM and $BAC both on my watchlist now.",
    likes: 8,
    reposts: 1,
    comments: 0,
  },
  {
    id: "12",
    sentiment: "bear",
    author: "Marcus Bell",
    handle: "marcus",
    time: "3d",
    text: "Unpopular take: $NVDA still isn't cheap after the drop. $AAPL looks better to me.",
    likes: 14,
    reposts: 2,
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
