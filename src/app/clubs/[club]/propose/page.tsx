import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { Island } from "@/components/islands/island";
import { majority, proposableStocks } from "@/lib/sample-chats";
import { clubs, getClub } from "@/lib/sample-portfolio";

export function generateStaticParams() {
  return clubs.map((c) => ({ club: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/clubs/[club]/propose">) {
  const { club } = await params;
  return { title: `New proposal · ${getClub(club)?.name ?? "Club"}` };
}

/** Propose a trade to a club. It goes to the club chat for a vote. */
export default async function ProposePage({ params }: PageProps<"/clubs/[club]/propose">) {
  const { club: slug } = await params;
  const club = getClub(slug);
  if (!club) notFound();
  return (
    <>
      <Link href={`/clubs/${club.slug}`} className="-ml-1 mb-5 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-foreground">
        <ChevronLeft className="size-4" />
        {club.name}
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">New proposal</h1>
      <p className="mt-1.5 mb-8 text-sm text-muted">
        It goes to the {club.name} chat, and members vote on it. Sample prices; saved on this device for now.
      </p>
      <Island
        name="ProposalForm"
        props={{
          club: { slug: club.slug, name: club.name },
          stocks: proposableStocks(),
          needed: majority(club.members.length),
          cash: club.cash,
        }}
      />
    </>
  );
}
