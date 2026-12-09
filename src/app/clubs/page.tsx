import { Plus, Ticket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PriceChart } from "@/components/chart/price-chart";
import { HoldingsList } from "@/components/portfolio/holdings-list";
import { clubHoldings } from "@/lib/holdings";

export const metadata = { title: "Clubs" };

/** The club's shared paper portfolio. Trades here are voted on. */
export default function ClubsPage() {
  const shares = clubHoldings.reduce((n, h) => n + h.shares, 0);
  return (
    <>
      <div className="mb-10">
        <PriceChart title="Clubs" shares={shares} />
      </div>
      <HoldingsList holdings={clubHoldings} />
      <div className="mt-8 flex flex-wrap gap-2">
        <Button variant="secondary" disabled>
          <Ticket className="size-4" />
          Join a club
        </Button>
        <Button disabled>
          <Plus className="size-4" />
          New club
        </Button>
      </div>
    </>
  );
}
