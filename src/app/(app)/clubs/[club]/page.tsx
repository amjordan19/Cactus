import { Island } from "@/components/islands/island";
import { clubs, getClub } from "@/lib/sample-portfolio";

export function generateStaticParams() {
  return clubs.map((c) => ({ club: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/clubs/[club]">) {
  const { club } = await params;
  return { title: getClub(club)?.name ?? "Club" };
}

/**
 * One club's shared paper portfolio. Trades here are voted on. Clubs you
 * start or join live on this device, so the page is drawn in the browser.
 */
export default async function ClubPage({ params }: PageProps<"/clubs/[club]">) {
  const { club: slug } = await params;
  return <Island name="ClubView" props={{ slug }} className="block" />;
}
