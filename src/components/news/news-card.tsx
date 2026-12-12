import Link from "next/link";
import { Newspaper } from "lucide-react";
import type { NewsItem } from "@/lib/sample-news";
import { NewsMeta } from "./news-meta";

/** A news story inside a feed post. Opens the story in the app. */
export function NewsCard({ item }: { item: NewsItem }) {
  return (
    <div className="mt-3 flex items-start gap-3 rounded-xl border border-border bg-surface-raised/40 px-4 py-3 transition-colors hover:border-border-strong">
      <Newspaper className="mt-0.5 size-4 shrink-0 text-muted" />
      <div className="min-w-0 flex-1">
        <Link href={`/news/${item.id}`} className="block text-sm leading-snug font-semibold hover:underline">
          {item.headline}
        </Link>
        <NewsMeta n={item} />
      </div>
    </div>
  );
}
