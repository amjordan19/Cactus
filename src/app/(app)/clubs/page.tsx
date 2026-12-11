import { Plus, Ticket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { ClubCard } from "@/components/portfolio/club-cards";
import { clubs } from "@/lib/sample-portfolio";

export const metadata = { title: "Clubs" };

/** Every club you're in. Open one to see its portfolio and votes. */
export default function ClubsPage() {
  return (
    <>
      <PageHeader
        title="Clubs"
        description="Every club you're in. Open one to see its portfolio, votes and members."
        actions={
          <>
            <Button variant="secondary" disabled>
              <Ticket className="size-4" />
              Join
            </Button>
            <Button disabled>
              <Plus className="size-4" />
              New club
            </Button>
          </>
        }
      />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2">
        {clubs.map((c) => (
          <ClubCard key={c.slug} club={c} />
        ))}
      </div>
      <p className="mt-6 text-xs text-subtle">Sample clubs and data.</p>
    </>
  );
}
