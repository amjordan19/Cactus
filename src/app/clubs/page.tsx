import { Plus, Ticket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PriceChart } from "@/components/chart/price-chart";
import { HoldingsList } from "@/components/portfolio/holdings-list";
import { ActivityList, BuyingPower } from "@/components/portfolio/sections";
import { Members, ProposalCard } from "@/components/portfolio/club-sections";
import { clubHoldings } from "@/lib/holdings";
import { club, clubActivity, clubCash, openProposal } from "@/lib/sample-portfolio";

export const metadata = { title: "Clubs" };

/** The club's shared paper portfolio. Trades here are voted on. */
export default function ClubsPage() {
  const shares = clubHoldings.reduce((n, h) => n + h.shares, 0);
  return (
    <>
      <div className="mb-10">
        <PriceChart title="Clubs" shares={shares} />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8">
        <div className="min-w-0 space-y-10">
          <ProposalCard p={openProposal} />
          <HoldingsList holdings={clubHoldings} />
          <ActivityList items={clubActivity} title="Club activity" />
        </div>
        <div className="min-w-0 space-y-10">
          <BuyingPower label="Club cash" amount={clubCash} />
          <Members name={club.name} members={club.members} />
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" disabled>
              <Ticket className="size-4" />
              Join a club
            </Button>
            <Button disabled>
              <Plus className="size-4" />
              New club
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
