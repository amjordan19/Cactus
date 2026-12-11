import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { Island } from "@/components/islands/island";
import { proposableStocks, proposalClubs } from "@/lib/sample-chats";

export const metadata = { title: "New proposal" };

/** Propose a trade to any of your clubs. */
export default function NewProposalPage() {
  return (
    <>
      <Link href="/proposals" className="-ml-1 mb-5 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-foreground">
        <ChevronLeft className="size-4" />
        Proposals
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">New proposal</h1>
      <p className="mt-1.5 mb-8 text-sm text-muted">
        It goes to the club chat, and members vote on it. Sample prices; saved on this device for now.
      </p>
      <Island name="ProposalForm" props={{ clubs: proposalClubs(), stocks: proposableStocks() }} />
    </>
  );
}
