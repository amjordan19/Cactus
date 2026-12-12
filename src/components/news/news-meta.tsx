import Link from "next/link";
import type { NewsItem } from "@/lib/sample-news";
import { NewsTime } from "./news-time";

/** "NVDA · Reuters · 25m", with the ticker linking to its stock page. */
export function NewsMeta({ n }: { n: NewsItem }) {
  return (
    <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-muted">
      {(n.symbols ?? (n.symbol ? [n.symbol] : [])).map((sym) => (
        <span key={sym} className="contents">
          <Link
            href={`/stocks/${sym}`}
            className="rounded-md bg-surface-raised px-1.5 py-0.5 font-semibold text-foreground hover:bg-surface-hover"
          >
            {sym}
          </Link>
          <span aria-hidden>·</span>
        </span>
      ))}
      {!(n.symbols?.length || n.symbol) && (
        <>
          <span className="rounded-md bg-surface-raised px-1.5 py-0.5 font-semibold">Market</span>
          <span aria-hidden>·</span>
        </>
      )}
      <span>{n.source}</span>
      <span aria-hidden>·</span>
      <NewsTime item={n} />
    </p>
  );
}
