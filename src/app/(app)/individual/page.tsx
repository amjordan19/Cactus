import Link from "next/link";
import { Island } from "@/components/islands/island";
import { SectionTitle } from "@/components/portfolio/sections";
import { NewsList } from "@/components/news/news-list";
import { liveMarketNews, updatedLabel } from "@/lib/market-data";
import { individualHoldings } from "@/lib/holdings";
import { pricesAsOf } from "@/lib/sample-market";
import { individualAccount } from "@/lib/sample-portfolio";
import { Snowfall } from "@/components/seasonal/snowfall";

export const metadata = { title: "Home" };

/** Your own paper portfolio, separate from any club. */
export default async function IndividualPage() {
  const liveNews = await liveMarketNews();
  return (
    <>
      <Snowfall />
      <div className="mb-5 sm:mb-8">
        <Island
          name="PriceChart"
          props={{ title: "Individual", positions: individualHoldings, account: individualAccount, book: "me", fit: true }}
        />
      </div>
      <div className="mb-10">
        <Island name="TotalRow" props={{}} className="block" />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8">
        <div className="min-w-0 space-y-10">
          <Island name="BookHoldings" props={{ book: "me" }} className="block" />
          <Island name="BookActivity" props={{ book: "me" }} className="block" />
          <section>
            <SectionTitle aside={<Link href="/clubs" className="font-medium hover:text-foreground">See all</Link>}>
              Your clubs
            </SectionTitle>
            <Island name="ClubTiles" props={{}} className="block" />
          </section>
        </div>
        <div className="min-w-0 space-y-10">
          <Island name="WatchlistLive" props={{ live: pricesAsOf ?? undefined }} className="block" />
          <section>
            <SectionTitle aside={liveNews ? updatedLabel(liveNews.at) : undefined}>Market news</SectionTitle>
            {liveNews?.items.length ? (
              <NewsList items={liveNews.items} />
            ) : (
              <p className="rounded-card border border-dashed border-border px-5 py-6 text-center text-sm text-muted">News isn&apos;t available right now.</p>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
