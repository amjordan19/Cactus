import Link from "next/link";
import type { NewsItem } from "@/lib/sample-news";
import { NewsMeta } from "./news-meta";
import { Island } from "@/components/islands/island";

/**
 * A list of headlines. Each opens its story in the app; tickers open the stock.
 * On a stock page pass `symbol`: the link then carries it ("fh-123~AMAT") so the
 * story page can find stories about stocks outside the app's own list.
 */
export function NewsList({ items, symbol }: { items: NewsItem[]; symbol?: string }) {
  return (
    <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
      {items.map((n) => (
        <li key={n.id} className="flex flex-wrap items-start gap-3 px-5 py-3.5">
          <div className="min-w-0 flex-1">
            <Link href={symbol ? `/news/${n.id}~${encodeURIComponent(symbol)}` : `/news/${n.id}`} className="block text-sm leading-snug font-semibold hover:underline">
              {n.headline}
            </Link>
            <NewsMeta n={n} />
          </div>
          <Island name="ShareNews" props={{ item: n }} />
        </li>
      ))}
    </ul>
  );
}
