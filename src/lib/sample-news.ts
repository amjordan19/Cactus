/** Sample headlines for the News section until a news source is connected. */
export type NewsItem = {
  id: string;
  symbol: string;
  headline: string;
  source: string;
  time: string;
};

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
