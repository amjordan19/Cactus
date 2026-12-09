import { Activity } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";

export const metadata = { title: "Activity" };

export default function ActivityPage() {
  return (
    <>
      <PageHeader
        title="Activity"
        description="Everything that happens in your clubs: proposals, votes, trades and new members."
      />
      <EmptyState
        icon={Activity}
        title="No activity yet"
        description="Your club's timeline will fill in as members propose, vote and trade."
      />
    </>
  );
}
