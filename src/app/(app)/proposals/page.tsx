import Link from "next/link";
import { Plus } from "lucide-react";
import { Island } from "@/components/islands/island";
import { PageHeader } from "@/components/ui/page-header";

export const metadata = { title: "Proposals" };

/** Every open vote across your clubs. New ones are made from a club page or chat. */
export default function ProposalsPage() {
  return (
    <>
      <PageHeader
        title="Proposals"
        description="What your clubs are voting on."
        actions={
          <Link
            href="/proposals/new"
            className="inline-flex items-center gap-1.5 rounded-full bg-navy px-4 py-2 text-sm font-semibold whitespace-nowrap text-white dark:bg-foreground dark:text-black"
          >
            <Plus className="size-4" /> New proposal
          </Link>
        }
      />
      <Island
        name="AllProposals"
        props={{ clubs: [], samples: [] }}
      />
    </>
  );
}
