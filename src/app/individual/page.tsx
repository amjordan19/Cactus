import { PriceChart } from "@/components/chart/price-chart";
import { HoldingsList } from "@/components/portfolio/holdings-list";
import Link from "next/link";
import { ActivityList, BuyingPower, SectionTitle, Watchlist } from "@/components/portfolio/sections";
import { ClubTile } from "@/components/portfolio/club-cards";
import { TotalCard } from "@/components/portfolio/total-card";
import { Island } from "@/components/islands/island";
import { news } from "@/lib/sample-news";
import { liveNewsFor, liveQuote, updatedLabel } from "@/lib/finnhub";
import { individualHoldings } from "@/lib/holdings";
import { clubs, individualActivity, individualCash, watchlist } from "@/lib/sample-portfolio";

export const metadata = { title: "Individual" };

/** Your own paper portfolio, separate from any club. */
export default async function IndividualPage() {
  const [liveNews, quotes] = await Promise.all([
    liveNewsFor([...new Set([...individualHoldings.map((h) => h.symbol), ...watchlist.map((w) => w.symbol)])]),
    Promise.all(watchlist.map((w) => liveQuote(w.symbol))),
  ]);
  const firstQuote = quotes.find(Boolean);
  const watch = watchlist.map((w, i) => {
    const q = quotes[i];
    return q ? { ...w, price: q.price, changePct: q.changePct } : w;
  });
  return (
    <>
      <div className="mb-8">
        <TotalCard />
      </div>
      <div className="mb-10">
        <PriceChart title="Individual" positions={individualHoldings} />
      </div>
      <div className="mb-10">
        <BuyingPower amount={individualCash} />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8">
        <div className="min-w-0 space-y-10">
          <HoldingsList holdings={individualHoldings} />
          <ActivityList items={individualActivity} />
          <section>
            <SectionTitle aside={<Link href="/clubs" className="font-medium hover:text-foreground">See all</Link>}>
              Your clubs
            </SectionTitle>
            <div className="-mx-6 flex snap-x scroll-px-6 gap-3 overflow-x-auto px-6 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0">
              {clubs.map((c) => (
                <ClubTile key={c.slug} club={c} />
              ))}
            </div>
          </section>
        </div>
        <div className="min-w-0 space-y-10">
          <Watchlist items={watch} live={firstQuote ? updatedLabel(firstQuote.at) : undefined} />
          <section>
            <SectionTitle aside={liveNews ? updatedLabel(liveNews.at) : "Sample data"}>News</SectionTitle>
            <Island name="NewsList" props={{ items: liveNews?.items ?? news }} />
          </section>
        </div>
      </div>
    </>
  );
}
