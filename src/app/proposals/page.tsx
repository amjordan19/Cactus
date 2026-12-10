import { Island } from "@/components/islands/island";
import { PageHeader } from "@/components/ui/page-header";
import { sampleVote } from "@/lib/sample-chats";
import { clubs } from "@/lib/sample-portfolio";

export const metadata = { title: "Proposals" };

/** Every open vote across your clubs. New ones are made from a club page or chat. */
export default function ProposalsPage() {
  const samples = clubs.flatMap((c) => {
    const v = sampleVote(c.slug);
    return v ? [{ ...v, slug: c.slug }] : [];
  });
  return (
    <>
      <PageHeader
        title="Proposals"
        description="Trades your clubs are voting on. Make a new one from a club's page or its chat."
      />
      <Island
        name="AllProposals"
        props={{ clubs: clubs.map((c) => ({ slug: c.slug, name: c.name, members: c.members.length })), samples }}
      />
    </>
  );
}
