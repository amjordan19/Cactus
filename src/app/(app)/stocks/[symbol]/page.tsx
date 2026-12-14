import Link from "next/link";
import { notFound } from "next/navigation";
import { PriceChart } from "@/components/chart/price-chart";
import { SectionTitle } from "@/components/portfolio/sections";
import { PostCard } from "@/components/social/post-card";
import { Island } from "@/components/islands/island";
import { NewsList } from "@/components/news/news-list";
import { chatTargets } from "@/lib/sample-chats";
import { getStock } from "@/lib/sample-stocks";
import { catalogSymbols } from "@/lib/catalog";
import { liveCompanyNews, liveProfile, liveQuote, updatedLabel } from "@/lib/finnhub";
import { inSnapshot } from "@/lib/sample-market";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function generateStaticParams() {
  return catalogSymbols.map((symbol) => ({ symbol }));
}

/** A known stock right away; any other ticker after looking it up. */
async function loadStock(raw: string) {
  const symbol = decodeURIComponent(raw).toUpperCase();
  const snap = inSnapshot(symbol);
  const known = getStock(symbol);
  if (known) return { s: known, quote: await liveQuote(symbol), snap };
  const [profile, quote] = await Promise.all([liveProfile(symbol), liveQuote(symbol)]);
  if (!quote) return null;
  return { s: getStock(symbol, profile ?? { name: symbol }, quote)!, quote, snap };
}

export async function generateMetadata({ params }: PageProps<"/stocks/[symbol]">) {
  const { symbol } = await params;
  const s = getStock(decodeURIComponent(symbol).toUpperCase());
  return { title: s ? `${s.symbol} · ${s.name}` : symbol.toUpperCase() };
}

/** One stock or ETF: chart, standard stats, what it is, who holds it, and posts about it. */
export default async function StockPage({ params }: PageProps<"/stocks/[symbol]">) {
  const { symbol } = await params;
  const found = await loadStock(symbol);
  if (!found) notFound();
  const { s, quote, snap } = found;
  const liveNews = await liveCompanyNews(s.symbol, 6);
  const stockNews = liveNews?.items ?? [];
  // A ticker outside the price snapshot: hand its price to the chart.
  const chartQuote =
    quote && !snap
      ? { [s.symbol]: { price: quote.price, prevClose: quote.prevClose, open: quote.open, high: quote.high, low: quote.low, t: quote.at } }
      : undefined;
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
          {s.kind}
          {s.sector && ` · ${s.sector}`}
        </p>
        <Island name="WatchStar" props={{ symbol: s.symbol, name: s.name }} />
      </div>
      <div className="mb-10">
        <PriceChart title={s.name} logo={s.symbol} positions={[{ symbol: s.symbol, shares: 1 }]} quotes={chartQuote} />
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
          {s.about && (
            <section>
              <SectionTitle>About</SectionTitle>
              <p className="text-[15px] leading-relaxed text-foreground">{s.about}</p>
            </section>
          )}
          <section>
            <SectionTitle aside={<Island name="FollowTicker" props={{ symbol: s.symbol, className: "px-3 py-1 text-xs" }} />}>
              Posts about {s.symbol}
            </SectionTitle>
            {s.posts.length > 0 ? (
              <ul className="divide-y divide-border rounded-card border border-border bg-surface">
                {s.posts.map((p) => (
                  <PostCard
                    key={p.id}
                    post={p}
                    href={`/social/post/${p.id}`}
                    actions={
                      <Island
                        name="PostActions"
                        props={{ href: `/social/post/${p.id}`, postId: p.id, likes: p.likes, reposts: p.reposts, replies: p.replies, targets: chatTargets }}
                      />
                    }
                  />
                ))}
              </ul>
            ) : (
              <p className="rounded-card border border-dashed border-border px-5 py-6 text-center text-sm text-muted">
                No posts about {s.symbol} yet. Follow it to see new ones in your Social feed.
              </p>
            )}
          </section>
          <section>
            <SectionTitle aside={liveNews ? updatedLabel(liveNews.at) : undefined}>News about {s.symbol}</SectionTitle>
            {stockNews.length ? (
              <NewsList items={stockNews} />
            ) : (
              <p className="rounded-card border border-dashed border-border px-5 py-6 text-center text-sm text-muted">
                No recent stories name {s.symbol}.
              </p>
            )}
          </section>
        </div>
        <div className="order-first min-w-0 space-y-10 lg:order-none">
          <Island name="TradeBar" props={{ symbol: s.symbol, name: s.name, price: quote?.price ?? s.price }} className="block" />
        </div>
      </div>
    </>
  );
}
