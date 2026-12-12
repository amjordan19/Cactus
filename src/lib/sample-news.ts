/** Sample headlines for the News section until a news source is connected. */
export type NewsItem = {
  id: string;
  /** The stock it's about, when known. */
  symbol?: string;
  /** Up to two stocks the story names (live news). */
  symbols?: string[];
  headline: string;
  source: string;
  /** Sample items carry a ready label; live ones carry a timestamp. */
  time?: string;
  at?: number;
  /** Short summary from the source (live news has one; full text isn't provided). */
  summary?: string;
  /** Link to the original story (live news). */
  url?: string;
};

/** "25m", "3h", "Dec 8" for a live story, or the sample label. */
export function newsTime(n: NewsItem, now?: number) {
  if (n.time || !n.at) return n.time ?? "";
  const m = Math.max(0, Math.round(((now ?? Date.now()) - n.at) / 60000));
  if (m < 60) return `${m}m`;
  const h = Math.round(m / 60);
  return h < 24 ? `${h}h` : new Date(n.at).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export const news: NewsItem[] = [
  {
    id: "n1",
    symbol: "NVDA",
    headline: "Chipmakers rally as data center orders keep climbing",
    source: "Sample Wire",
    time: "25m",
    summary: "Orders for chips used in data centers rose again last quarter, and suppliers say demand is still ahead of what they can build. Shares of the biggest chipmakers climbed as investors bet the spending will keep going into next year.",
  },
  {
    id: "n2",
    symbol: "SPY",
    headline: "Stocks edge higher ahead of this week's jobs report",
    source: "Market Daily",
    time: "1h",
    summary: "Major indexes inched up in early trading as investors waited for Friday's jobs numbers, which could shape the Fed's next move on interest rates.",
  },
  {
    id: "n3",
    symbol: "AAPL",
    headline: "Apple's new lineup draws strong early reviews",
    source: "Tech Ledger",
    time: "3h",
    summary: "Early reviews of Apple's newest phones and laptops point to better battery life and faster chips. Analysts expect a strong holiday quarter.",
  },
  {
    id: "n4",
    symbol: "QQQ",
    headline: "Tech funds see record inflows this month",
    source: "Fund Watch",
    time: "5h",
    summary: "Funds that track big tech companies pulled in more new money this month than in any month on record, led by Nasdaq-100 funds.",
  },
  {
    id: "n5",
    symbol: "MSFT",
    headline: "Microsoft expands cloud partnerships with three banks",
    source: "Sample Wire",
    time: "Yesterday",
    summary: "Microsoft signed cloud deals with three large banks, moving more of their systems onto its Azure platform over the next two years.",
  },
];

export const getNews = (id?: string) => news.find((n) => n.id === id);
