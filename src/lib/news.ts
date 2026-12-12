import { liveCompanyNews, liveMarketNews } from "./finnhub";
import { stockSymbols } from "./sample-stocks";
import { news as sampleNews, type NewsItem } from "./sample-news";

/** Every story the app can currently show (live, plus sample ones shared in sample posts). */
export async function allStories(): Promise<NewsItem[]> {
  const [market, ...perStock] = await Promise.all([
    liveMarketNews(),
    ...stockSymbols.map((s) => liveCompanyNews(s)),
  ]);
  const seen = new Set<string>();
  return [...sampleNews, ...(market?.items ?? []), ...perStock.flatMap((r) => r?.items ?? [])].filter(
    (n) => !seen.has(n.id) && seen.add(n.id),
  );
}

export async function findStory(id: string) {
  const all = await allStories();
  const story = all.find((n) => n.id === id);
  const related = story?.symbol ? all.filter((n) => (n.symbols ?? [n.symbol]).includes(story.symbol) && n.id !== id).slice(0, 4) : [];
  return { story, related };
}
