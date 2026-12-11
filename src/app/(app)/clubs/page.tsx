import { PageHeader } from "@/components/ui/page-header";
import { Island } from "@/components/islands/island";

export const metadata = { title: "Clubs" };

/** Every club you're in. Open one to see its portfolio and votes. */
export default function ClubsPage() {
  return (
    <>
      <PageHeader
        title="Clubs"
        description="Every club you're in. Open one to see its portfolio, votes and members."
        actions={<Island name="ClubActions" props={{}} />}
      />
      <Island name="ClubList" props={{}} className="block" />
      <p className="mt-6 text-xs text-subtle">Sample clubs and data.</p>
    </>
  );
}
