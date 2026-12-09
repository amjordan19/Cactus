import { PriceChart } from "@/components/chart/price-chart";
import { HoldingsList } from "@/components/portfolio/holdings-list";
import { individualHoldings } from "@/lib/holdings";

export const metadata = { title: "Individual" };

/** Your own paper portfolio, separate from any club. */
export default function IndividualPage() {
  const shares = individualHoldings.reduce((n, h) => n + h.shares, 0);
  return (
    <>
      <div className="mb-10">
        <PriceChart title="Individual" shares={shares} />
      </div>
      <HoldingsList holdings={individualHoldings} />
    </>
  );
}
