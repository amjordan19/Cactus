"use client";

import { useLocalData } from "@/lib/local-store";
import { ChatVote, type VoteCardProposal } from "@/components/messages/chat-vote";

/** Open votes for one club: the sample one plus any you've made. */
export function ClubProposals({ slug, members, sample }: { slug: string; members: number; sample?: VoteCardProposal }) {
  const data = useLocalData();
  const mine = data.proposals
    .filter((p) => p.club === slug)
    .reverse()
    .map((p) => ({ ...p, proposer: "You", closesIn: "New" }));
  const all = [...mine, ...(sample ? [sample] : [])];
  if (!all.length) return <p className="rounded-card border border-dashed border-border px-5 py-6 text-center text-sm text-muted">No open votes.</p>;
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
      {all.map((p) => (
        <ChatVote key={p.id} p={p} members={members} />
      ))}
    </div>
  );
}

/** Every open vote across your clubs, for the Proposals page. */
export function AllProposals({
  clubs,
  samples,
}: {
  clubs: { slug: string; name: string; members: number }[];
  samples: (VoteCardProposal & { slug: string })[];
}) {
  const data = useLocalData();
  const mine = data.proposals
    .slice()
    .reverse()
    .map((p) => ({ ...p, proposer: "You", closesIn: "New", slug: p.club, club: clubs.find((c) => c.slug === p.club)?.name }));
  const all = [...mine, ...samples];
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {all.map((p) => (
        <ChatVote key={p.id} p={p} members={clubs.find((c) => c.slug === p.slug)?.members ?? 1} showClub />
      ))}
    </div>
  );
}
