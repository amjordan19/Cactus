import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { Island } from "@/components/islands/island";
import { clubSettingsSections } from "@/lib/settings-sections";
import { clubs, getClub } from "@/lib/sample-portfolio";

export function generateStaticParams() {
  return clubs.map((c) => ({ club: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/clubs/[club]/settings">) {
  const { club } = await params;
  return { title: `Settings · ${getClub(club)?.name ?? "Club"}` };
}

/** One club's own rules: voting, purchasing, general and chat. */
export default async function ClubSettingsPage({ params }: PageProps<"/clubs/[club]/settings">) {
  const { club: slug } = await params;
  const club = getClub(slug);
  if (!club) notFound();
  return (
    <div className="max-w-2xl">
      <Link href={`/clubs/${club.slug}`} className="-ml-1 mb-5 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-foreground">
        <ChevronLeft className="size-4" />
        {club.name}
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Club settings</h1>
      <p className="mt-1.5 text-sm text-muted">
        These rules apply only to {club.name}, and they&apos;re locked. To change one, propose the change and the club
        votes on it. It takes effect only if the vote passes, following the club&apos;s &ldquo;Settings changes&rdquo; rule.
      </p>
      <div className="mb-10" />
      <div className="space-y-14">
        {clubSettingsSections.map((s) => (
          <section key={s.slug} id={`cs-${s.slug}`} className="scroll-mt-20">
            <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
              <s.icon className="size-5 text-subtle" />
              {s.title}
            </h2>
            <p className="mt-1 mb-5 text-sm text-muted">{s.description}</p>
            {s.cards && (
              <Island
                name="LockedSettings"
                props={{ cards: s.cards, club: { slug: club.slug, name: club.name, members: club.members.length } }}
              />
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
