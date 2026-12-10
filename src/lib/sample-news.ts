/** Sample headlines for the News section until a news source is connected. */
export type NewsItem = {
  id: string;
  /** The stock it's about, when known. */
  symbol?: string;
  headline: string;
  source: string;
  /** Sample items carry a ready label; live ones carry a timestamp. */
  time?: string;
  at?: number;
  /** Link to the full story (live news). */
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
  },
  {
    id: "n2",
    symbol: "SPY",
    headline: "Stocks edge higher ahead of this week's jobs report",
    source: "Market Daily",
    time: "1h",
  },
  {
    id: "n3",
    symbol: "AAPL",
    headline: "Apple's new lineup draws strong early reviews",
    source: "Tech Ledger",
    time: "3h",
  },
  {
    id: "n4",
    symbol: "QQQ",
    headline: "Tech funds see record inflows this month",
    source: "Fund Watch",
    time: "5h",
  },
  {
    id: "n5",
    symbol: "MSFT",
    headline: "Microsoft expands cloud partnerships with three banks",
    source: "Sample Wire",
    time: "Yesterday",
  },
];

export const getNews = (id?: string) => news.find((n) => n.id === id);
