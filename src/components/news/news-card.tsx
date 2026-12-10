import Link from "next/link";
import { Newspaper } from "lucide-react";
import type { NewsItem } from "@/lib/sample-news";

/** A news story as it appears inside a feed post. */
export function NewsCard({ item }: { item: NewsItem }) {
  return (
    <Link
      href={`/stocks/${item.symbol}`}
      className="mt-3 flex items-start gap-3 rounded-xl border border-border bg-surface-raised/40 px-4 py-3 transition-colors hover:border-border-strong"
    >
      <Newspaper className="mt-0.5 size-4 shrink-0 text-muted" />
      <div className="min-w-0 flex-1">
        <p className="text-sm leading-snug font-semibold">{item.headline}</p>
        <p className="mt-1 text-xs text-muted">
          <span className="font-semibold text-foreground">{item.symbol}</span> · {item.source} · {item.time}
        </p>
      </div>
    </Link>
  );
}
