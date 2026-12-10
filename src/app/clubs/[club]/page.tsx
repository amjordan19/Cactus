import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { PriceChart } from "@/components/chart/price-chart";
import { HoldingsList } from "@/components/portfolio/holdings-list";
import { ActivityList, BuyingPower } from "@/components/portfolio/sections";
import { Members, ProposalCard } from "@/components/portfolio/club-sections";
import { clubs, getClub } from "@/lib/sample-portfolio";

export function generateStaticParams() {
  return clubs.map((c) => ({ club: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/clubs/[club]">) {
  const { club } = await params;
  return { title: getClub(club)?.name ?? "Club" };
}

/** One club's shared paper portfolio. Trades here are voted on. */
export default async function ClubPage({ params }: PageProps<"/clubs/[club]">) {
  const { club: slug } = await params;
  const club = getClub(slug);
  if (!club) notFound();

  return (
    <>
      <Link
        href="/clubs"
        className="-ml-1 mb-5 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-foreground"
      >
        <ChevronLeft className="size-4" />
        All clubs
      </Link>
      <div className="mb-10">
        <PriceChart title={club.name} positions={club.holdings} />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8">
        <div className="min-w-0 space-y-10">
          {club.proposal && <ProposalCard p={club.proposal} members={club.members.length} />}
          <HoldingsList holdings={club.holdings} />
          <ActivityList items={club.activity} title="Club activity" />
        </div>
        <div className="min-w-0 space-y-10">
          <BuyingPower label="Club cash" amount={club.cash} />
          <Members name="Members" members={club.members} />
        </div>
      </div>
    </>
  );
}
