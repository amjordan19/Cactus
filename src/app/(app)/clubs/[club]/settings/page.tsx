import { Island } from "@/components/islands/island";
import { ClubRulesList } from "@/components/club/club-rules-list";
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
  // Clubs started on this device aren't known here: default rules, members from the device.
  const c = getClub(slug);
  const club = { slug, name: c?.name ?? "Club", members: c?.members ?? [] };
  return (
    <div className="max-w-2xl">
      <Island name="ClubBackLink" props={{ slug }} />
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Club settings</h1>
      <p className="mt-1.5 text-sm text-muted">
        Changes need a club vote.
      </p>
      <div className="mb-10" />
      <div className="space-y-14">
        <section id="cs-name" className="scroll-mt-20">
          <h2 className="mb-5 text-xl font-semibold tracking-tight">Name</h2>
          <Island name="NameSetting" props={{ club: { slug: club.slug, name: club.name, members: club.members.length } }} />
        </section>
        <section id="cs-about" className="scroll-mt-20">
          <h2 className="mb-5 text-xl font-semibold tracking-tight">Description</h2>
          <Island name="DescriptionSetting" props={{ club: { slug: club.slug, name: club.name, members: club.members.length } }} />
        </section>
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
        <ClubRulesList />
      </div>
    </div>
  );
}
