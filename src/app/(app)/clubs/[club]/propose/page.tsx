import { Island } from "@/components/islands/island";
import { clubs, getClub } from "@/lib/sample-portfolio";

export function generateStaticParams() {
  return clubs.map((c) => ({ club: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/clubs/[club]/propose">) {
  const { club } = await params;
  return { title: `New proposal · ${getClub(club)?.name ?? "Club"}` };
}

/** Propose a trade to a club. It goes to the club for a vote. */
export default async function ProposePage({ params }: PageProps<"/clubs/[club]/propose">) {
  const { club: slug } = await params;
  return (
    <>
      <Island name="ClubBackLink" props={{ slug }} />
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">New proposal</h1>
      <p className="mt-1.5 mb-8 text-sm text-muted">Members vote on it, and it goes through once enough say yes. Saved on this device for now.</p>
      <Island name="ProposalForm" props={{ only: slug }} />
    </>
  );
}
