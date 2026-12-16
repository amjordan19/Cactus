"use client";

import { ChevronDown } from "lucide-react";
import { useLocalData } from "@/lib/local-store";
import { useBooks } from "@/lib/books";
import { useNow } from "@/lib/vote-sim";
import { ChatVote, isDone, type VoteCardProposal } from "@/components/messages/chat-vote";

type Row = VoteCardProposal & { members: number; slug?: string };

/** Open votes first; finished ones fold into a collapsed Completed section. */
function SplitList({ rows, showClub, grid }: { rows: Row[]; showClub?: boolean; grid: string }) {
  const { votes, canceled } = useLocalData();
  const books = useBooks();
  const now = useNow();
  const doneOf = (p: Row) =>
    isDone(p, { slug: p.slug, members: p.members, mine: votes[p.id], now, myShare: books.get(p.slug ?? "")?.share, canceledAt: canceled?.[p.id] });
  const open = rows.filter((p) => !doneOf(p));
  const done = rows.filter(doneOf);
  return (
    <div>
      {open.length ? (
        <div className={grid}>
          {open.map((p) => (
            <ChatVote key={p.id} p={p} members={p.members} showClub={showClub} slug={p.slug} />
          ))}
        </div>
      ) : (
        <p className="rounded-card border border-dashed border-border px-5 py-6 text-center text-sm text-muted">No open votes.</p>
      )}
      {done.length > 0 && (
        <details className="group mt-5">
          <summary className="flex cursor-pointer list-none items-center gap-1.5 text-sm font-semibold text-muted hover:text-foreground [&::-webkit-details-marker]:hidden">
            Completed ({done.length})
            <ChevronDown className="size-4 transition-transform group-open:rotate-180" />
          </summary>
          <div className={`${grid} mt-3 opacity-80`}>
            {done.map((p) => (
              <ChatVote key={p.id} p={p} members={p.members} showClub={showClub} slug={p.slug} />
            ))}
          </div>
        </details>
      )}
    </div>
  );
}

/** Votes for one club: the sample ones plus any you've made. */
export function ClubProposals({ slug, members, samples }: { slug: string; members: number; samples: VoteCardProposal[] }) {
  const data = useLocalData();
  const mine = data.proposals
    .filter((p) => p.club === slug)
    .reverse()
    .map((p) => ({ ...p, proposer: p.proposer ?? "You", closesIn: "New" }));
  const rows = [...mine, ...samples].map((p) => ({ ...p, members, slug }));
  return <SplitList rows={rows} grid="grid gap-3 sm:grid-cols-2 lg:grid-cols-1" />;
}

/** Every vote across your clubs, for the Proposals page. */
export function AllProposals({
  clubs: given,
  samples,
}: {
  clubs: { slug: string; name: string; members: number }[];
  samples: (VoteCardProposal & { slug: string })[];
}) {
  const data = useLocalData();
  const books = useBooks();
  // Your clubs on this device, plus any passed in (none for a fresh account).
  const clubs = [...given, ...books.clubs.map((c) => ({ slug: c.slug, name: c.name, members: c.members.length }))];
  const mine = data.proposals
    .filter((p) => clubs.some((c) => c.slug === p.club))
    .slice()
    .reverse()
    .map((p) => ({ ...p, proposer: p.proposer ?? "You", closesIn: "New", slug: p.club, club: clubs.find((c) => c.slug === p.club)?.name }));
  const rows = [...mine, ...samples].map((p) => ({ ...p, members: clubs.find((c) => c.slug === p.slug)?.members ?? 1 }));
  return <SplitList rows={rows} showClub grid="grid gap-4 md:grid-cols-2" />;
}
