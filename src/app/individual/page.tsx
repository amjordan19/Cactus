import { PriceChart } from "@/components/chart/price-chart";
import { HoldingsList } from "@/components/portfolio/holdings-list";
import { ActivityList, BuyingPower, Watchlist } from "@/components/portfolio/sections";
import { individualHoldings } from "@/lib/holdings";
import { individualActivity, individualCash, watchlist } from "@/lib/sample-portfolio";

export const metadata = { title: "Individual" };

/** Your own paper portfolio, separate from any club. */
export default function IndividualPage() {
  const shares = individualHoldings.reduce((n, h) => n + h.shares, 0);
  return (
    <>
      <div className="mb-10">
        <PriceChart title="Individual" shares={shares} />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8">
        <div className="min-w-0 space-y-10">
          <HoldingsList holdings={individualHoldings} />
          <ActivityList items={individualActivity} />
        </div>
        <div className="min-w-0 space-y-10">
          <BuyingPower amount={individualCash} />
          <Watchlist items={watchlist} />
        </div>
      </div>
    </>
  );
}
