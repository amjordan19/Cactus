import { Plus, Vote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Segmented } from "@/components/ui/tabs";

export const metadata = { title: "Proposals" };

export default function ProposalsPage() {
  return (
    <>
      <PageHeader
        title="Proposals"
        description="Trades your clubs are voting on. A proposal executes when it passes."
        actions={
          <Button disabled>
            <Plus className="size-4" />
            Propose trade
          </Button>
        }
      />
      <div className="mb-6 overflow-x-auto">
        <Segmented
          active="Open"
          items={[
            { label: "Open", count: 0 },
            { label: "Passed", count: 0 },
            { label: "Rejected", count: 0 },
          ]}
        />
      </div>
      <EmptyState
        icon={Vote}
        title="Nothing to vote on"
        description="When someone in your club proposes a buy or sell, it shows up here with the vote tally and time left."
      />
    </>
  );
}
