import { BriefcaseBusiness } from "lucide-react";
import { CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { PriceChart } from "@/components/chart/price-chart";
import { Stat } from "@/components/ui/stat";

export const metadata = { title: "Portfolio" };

export default function PortfolioPage() {
  return (
    <>
      <PageHeader
        title="Portfolio"
        description="Your club's paper holdings and performance."
      />
      <div className="mb-10">
        <PriceChart />
      </div>
      <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <Stat className="col-span-2 sm:col-span-1" label="Total value" value="$0.00" change="+0.00%" trend="flat" />
        <Stat label="Today" value="$0.00" change="+0.00%" trend="flat" />
        <Stat label="Cash" value="$0.00" />
      </div>
      <section className="rounded-card border border-border bg-surface">
        <div className="border-b border-border px-5 py-4">
          <CardTitle>Holdings</CardTitle>
        </div>
        <EmptyState
          className="rounded-none border-0"
          icon={BriefcaseBusiness}
          title="No holdings yet"
          description="Positions appear here once your club's first proposal passes."
        />
      </section>
    </>
  );
}
