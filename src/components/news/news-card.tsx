import Link from "next/link";
import { ExternalLink, Newspaper } from "lucide-react";
import type { NewsItem } from "@/lib/sample-news";
import { NewsTime } from "./news-time";

/** A news story as it appears inside a feed post. */
export function NewsCard({ item }: { item: NewsItem }) {
  const body = (
    <>
      <Newspaper className="mt-0.5 size-4 shrink-0 text-muted" />
      <div className="min-w-0 flex-1">
        <p className="text-sm leading-snug font-semibold">{item.headline}</p>
        <p className="mt-1 text-xs text-muted">
          {item.symbol && <span className="font-semibold text-foreground">{item.symbol} · </span>}
          {item.source} · <NewsTime item={item} />
        </p>
      </div>
      {item.url && <ExternalLink className="mt-0.5 size-3.5 shrink-0 text-subtle" />}
    </>
  );
  const cls = "mt-3 flex items-start gap-3 rounded-xl border border-border bg-surface-raised/40 px-4 py-3 transition-colors hover:border-border-strong";
  if (item.url)
    return (
      <a href={item.url} target="_blank" rel="noopener noreferrer" className={cls}>
        {body}
      </a>
    );
  return (
    <Link href={item.symbol ? `/stocks/${item.symbol}` : "/social"} className={cls}>
      {body}
    </Link>
  );
}
