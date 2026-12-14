import { Island } from "@/components/islands/island";
import { feed } from "@/lib/sample-feed";
import { chatTargets } from "@/lib/sample-chats";
import { postTickers } from "@/components/social/post-card";

export function generateStaticParams() {
  // Every ticker the sample posts mention, plus "__local", the page used for
  // tickers that only your own posts mention (the mockup fills in the symbol).
  const tickers = new Set(feed.flatMap((p) => postTickers(p)));
  return [...[...tickers].map((symbol) => ({ symbol })), { symbol: "__local" }];
}

export async function generateMetadata({ params }: PageProps<"/social/stock/[symbol]">) {
  const { symbol } = await params;
  return { title: `$${symbol} on Social` };
}

/** One stock on Social: all its posts and Follow. */
export default async function SocialStockPage({ params }: PageProps<"/social/stock/[symbol]">) {
  const { symbol } = await params;
  return <Island name="StockFeed" props={{ symbol: symbol === "__local" ? symbol : symbol.toUpperCase(), posts: feed, targets: chatTargets }} className="block" />;
}
