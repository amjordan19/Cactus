import { Plus, Ticket, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";

export const metadata = { title: "Clubs" };

export default function ClubsPage() {
  return (
    <>
      <PageHeader
        title="Clubs"
        description="Pool ideas with friends. Every trade is proposed and voted on by the club."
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
      <EmptyState
        icon={Users}
        title="You're not in a club yet"
        description="Start a club and invite friends, or join one with an invite code. Clubs arrive in the next update."
      />
    </>
  );
}
