import { liveCompanyNews, liveMarketNews, liveNewsFor } from "./finnhub";
import { individualHoldings } from "./holdings";
import { watchlist } from "./sample-portfolio";
import { stockSymbols } from "./sample-stocks";
import { news as sampleNews, type NewsItem } from "./sample-news";

/** Symbols whose news shows on Home. */
export const homeNewsSymbols = [...new Set([...individualHoldings.map((h) => h.symbol), ...watchlist.map((w) => w.symbol)])];

/** Every story the app can currently show (sample plus live, deduped). */
export async function allStories(): Promise<NewsItem[]> {
  const [home, market, ...perStock] = await Promise.all([
    liveNewsFor(homeNewsSymbols),
    liveMarketNews(),
    ...stockSymbols.map((s) => liveCompanyNews(s)),
  ]);
  const seen = new Set<string>();
  return [...sampleNews, ...(home?.items ?? []), ...(market?.items ?? []), ...perStock.flatMap((r) => r?.items ?? [])].filter(
    (n) => !seen.has(n.id) && seen.add(n.id),
  );
}

export async function findStory(id: string) {
  const all = await allStories();
  const story = all.find((n) => n.id === id);
  const related = story?.symbol ? all.filter((n) => n.symbol === story.symbol && n.id !== id).slice(0, 4) : [];
  return { story, related };
}
