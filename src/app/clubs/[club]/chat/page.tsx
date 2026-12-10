import { notFound } from "next/navigation";
import { ClubHeader } from "@/components/club/club-header";
import { ClubChat } from "@/components/club/club-chat";
import { clubs, getClub } from "@/lib/sample-portfolio";

export function generateStaticParams() {
  return clubs.map((c) => ({ club: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/clubs/[club]/chat">) {
  const { club } = await params;
  return { title: `${getClub(club)?.name ?? "Club"} chat` };
}

/** The club's group chat. Proposals and trades show up here as they happen. */
export default async function ClubChatPage({ params }: PageProps<"/clubs/[club]/chat">) {
  const { club: slug } = await params;
  const club = getClub(slug);
  if (!club) notFound();
  return (
    <>
      <ClubHeader slug={club.slug} active="chat" />
      <ClubChat club={club} />
      <p className="mx-auto mt-3 max-w-2xl text-xs text-subtle">
        Sample chat. Sending messages comes later. Turn proposals off in Settings, Club chat.
      </p>
    </>
  );
}
