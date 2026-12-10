import Link from "next/link";
import { notFound } from "next/navigation";
import { Plus } from "lucide-react";
import { PriceChart } from "@/components/chart/price-chart";
import { SectionTitle } from "@/components/portfolio/sections";
import { PostCard } from "@/components/social/post-card";
import { Island } from "@/components/islands/island";
import { NewsList } from "@/components/news/news-list";
import { chatTargets } from "@/lib/sample-chats";
import { getStock, stockSymbols } from "@/lib/sample-stocks";
import { liveCompanyNews, liveQuote, updatedLabel } from "@/lib/finnhub";
import { news as sampleNews } from "@/lib/sample-news";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function generateStaticParams() {
  return stockSymbols.map((symbol) => ({ symbol }));
}

export async function generateMetadata({ params }: PageProps<"/stocks/[symbol]">) {
  const { symbol } = await params;
  const s = getStock(symbol);
  return { title: s ? `${s.symbol} · ${s.name}` : "Stock" };
}

/** One stock or ETF: chart, standard stats, what it is, who holds it, and posts about it. */
export default async function StockPage({ params }: PageProps<"/stocks/[symbol]">) {
  const { symbol } = await params;
  const s = getStock(symbol.toUpperCase());
  if (!s) notFound();
  const [quote, liveNews] = await Promise.all([liveQuote(s.symbol), liveCompanyNews(s.symbol)]);
  const stockNews = liveNews?.items ?? sampleNews.filter((n) => n.symbol === s.symbol);
  const stats: [string, string][] = quote
    ? [
        ["Price", usd.format(quote.price)],
        ["Today", `${quote.change >= 0 ? "+" : "−"}${usd.format(Math.abs(quote.change))} (${quote.changePct.toFixed(2)}%)`],
        ["Open", usd.format(quote.open)],
        ["Day high", usd.format(quote.high)],
        ["Day low", usd.format(quote.low)],
        ["Prev close", usd.format(quote.prevClose)],
        ...s.stats.filter(([k]) => !["Open", "Today's high", "Today's low", "Previous close", "52-week high", "52-week low"].includes(k)),
      ]
    : s.stats;

  return (
    <>
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-sm text-muted">
          <span className="rounded-md bg-navy px-1.5 py-0.5 text-xs font-bold tracking-wide text-white dark:bg-surface-hover">{s.symbol}</span>
          {s.kind} · {s.sector}
        </p>
        <Link
          href="/proposals/new"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-navy px-4 py-2 text-sm font-semibold text-white dark:bg-foreground dark:text-black"
        >
          <Plus className="size-4" /> Propose
        </Link>
      </div>
      <div className="mb-10">
        <PriceChart title={s.name} positions={[{ symbol: s.symbol, shares: 1 }]} />
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8">
        <div className="min-w-0 space-y-10">
          <section>
            <SectionTitle aside={quote ? `Price ${updatedLabel(quote.at).replace("Updated", "updated")} · rest sample` : "Sample data"}>Stats</SectionTitle>
            <dl className="grid grid-cols-2 gap-x-6 rounded-card border border-border bg-surface px-5 py-2 sm:grid-cols-3">
              {stats.map(([k, v]) => (
                <div key={k} className="border-t border-border py-3 [&:nth-child(-n+2)]:border-t-0 sm:[&:nth-child(3)]:border-t-0">
                  <dt className="text-xs text-muted">{k}</dt>
                  <dd className="tabular mt-0.5 text-sm font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
          </section>
          {stockNews.length > 0 && (
            <section>
              <SectionTitle aside={liveNews ? updatedLabel(liveNews.at) : "Sample data"}>News</SectionTitle>
              <NewsList items={stockNews} />
            </section>
          )}
          <section>
            <SectionTitle>About</SectionTitle>
            <p className="text-[15px] leading-relaxed text-foreground">{s.about}</p>
          </section>
          {s.posts.length > 0 && (
            <section>
              <SectionTitle>Posts about {s.symbol}</SectionTitle>
              <ul className="divide-y divide-border rounded-card border border-border bg-surface">
                {s.posts.map((p) => (
                  <PostCard
                    key={p.id}
                    post={p}
                    actions={
                      <Island
                        name="PostActions"
                        props={{ postId: p.id, likes: p.likes, reposts: p.reposts, replies: p.replies, targets: chatTargets }}
                      />
                    }
                  />
                ))}
              </ul>
            </section>
          )}
        </div>
        <div className="order-first min-w-0 space-y-10 lg:order-none">
          <section>
            <SectionTitle>Who owns it</SectionTitle>
            {s.positions.length ? (
              <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
                {s.positions.map((p) => (
                  <li key={p.where}>
                    <Link href={p.href} className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-surface-raised/60">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{p.where}</p>
                        <p className="text-xs text-muted">
                          {p.shares} {p.shares === 1 ? "share" : "shares"}
                        </p>
                      </div>
                      <p className="tabular text-sm font-semibold">{usd.format(p.value)}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-card border border-dashed border-border px-5 py-6 text-center text-sm text-muted">
                You and your clubs don&apos;t own {s.symbol} yet.
              </p>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
