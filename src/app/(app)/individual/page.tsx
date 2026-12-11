import Link from "next/link";
import { Island } from "@/components/islands/island";
import { SectionTitle } from "@/components/portfolio/sections";
import { NewsList } from "@/components/news/news-list";
import { homeNewsSymbols } from "@/lib/news";
import { news } from "@/lib/sample-news";
import { liveNewsFor, updatedLabel } from "@/lib/finnhub";
import { individualHoldings } from "@/lib/holdings";
import { pricesAsOf } from "@/lib/sample-market";
import { individualAccount } from "@/lib/sample-portfolio";

export const metadata = { title: "Home" };

/** Your own paper portfolio, separate from any club. */
export default async function IndividualPage() {
  const liveNews = await liveNewsFor(homeNewsSymbols);
  return (
    <>
      <div className="mb-8">
        <Island
          name="PriceChart"
          props={{ title: "Individual", positions: individualHoldings, account: individualAccount, book: "me" }}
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
            <SectionTitle aside={liveNews ? updatedLabel(liveNews.at) : "Sample data"}>News</SectionTitle>
            <NewsList items={liveNews?.items ?? news} />
          </section>
        </div>
      </div>
    </>
  );
}
