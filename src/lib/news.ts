import { liveCompanyNews, liveMarketNews } from "./market-data";
import { stockSymbols } from "./sample-stocks";
import { news as sampleNews, type NewsItem } from "./sample-news";

/** Every story the app can currently show (live, plus sample ones shared in sample posts). */
export async function allStories(extra?: string): Promise<NewsItem[]> {
  const symbols = extra && !stockSymbols.includes(extra) ? [...stockSymbols, extra] : stockSymbols;
  const [market, ...perStock] = await Promise.all([
    liveMarketNews(),
    ...symbols.map((s) => liveCompanyNews(s, 50)),
  ]);
  const seen = new Set<string>();
  return [...sampleNews, ...(market?.items ?? []), ...perStock.flatMap((r) => r?.items ?? [])].filter(
    (n) => !seen.has(n.id) && seen.add(n.id),
  );
}

/** `param` may carry a ticker after "~" (see NewsList) so stocks outside the app's list still open. */
export async function findStory(param: string) {
  const [id, sym] = decodeURIComponent(param).split("~");
  const all = await allStories(sym?.toUpperCase());
  const story = all.find((n) => n.id === id);
  const related = story?.symbol ? all.filter((n) => (n.symbols ?? [n.symbol]).includes(story.symbol) && n.id !== id).slice(0, 4) : [];
  return { id, story, related };
}
