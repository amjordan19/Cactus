import Link from "next/link";
import type { NewsItem } from "@/lib/sample-news";
import { NewsTime } from "./news-time";

/** "NVDA · Reuters · 25m", with the ticker linking to its stock page. */
export function NewsMeta({ n }: { n: NewsItem }) {
  return (
    <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-muted">
      {n.symbol && (
        <>
          <Link
            href={`/stocks/${n.symbol}`}
            className="rounded-md bg-surface-raised px-1.5 py-0.5 font-semibold text-foreground hover:bg-surface-hover"
          >
            {n.symbol}
          </Link>
          <span aria-hidden>·</span>
        </>
      )}
      <span>{n.source}</span>
      <span aria-hidden>·</span>
      <NewsTime item={n} />
    </p>
  );
}
