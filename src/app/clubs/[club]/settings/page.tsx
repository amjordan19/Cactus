import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { Island } from "@/components/islands/island";
import { clubSettingsSections } from "@/lib/settings-sections";
import { clubSettingsKey } from "@/lib/settings-store";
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
        These rules apply only to {club.name}. Other clubs keep their own. For now they save on this device; later,
        changes will follow the club&apos;s settings-change rule.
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
            {s.cards && <Island name="SettingsForm" props={{ cards: s.cards, storageKey: clubSettingsKey(club.slug) }} />}
          </section>
        ))}
      </div>
    </div>
  );
}
