import { notFound } from "next/navigation";
import { ClubHeader } from "@/components/club/club-header";
import { PriceChart } from "@/components/chart/price-chart";
import { HoldingsList } from "@/components/portfolio/holdings-list";
import { ActivityList, BuyingPower, SectionTitle } from "@/components/portfolio/sections";
import { Members } from "@/components/portfolio/club-sections";
import { Island } from "@/components/islands/island";
import { sampleVotes } from "@/lib/sample-chats";
import Link from "next/link";
import { Plus } from "lucide-react";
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
      <ClubHeader slug={club.slug} />
      <div className="mb-10">
        <PriceChart title={club.name} positions={club.holdings} account={club.account} />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8">
        <div className="min-w-0 space-y-10">
          <section>
            <SectionTitle
              aside={
                <Link href={`/clubs/${club.slug}/propose`} className="inline-flex items-center gap-1 font-semibold text-foreground hover:underline">
                  <Plus className="size-4" /> New proposal
                </Link>
              }
            >
              Open votes
            </SectionTitle>
            <Island name="ClubProposals" props={{ slug: club.slug, members: club.members.length, samples: sampleVotes(club.slug) }} />
          </section>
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
