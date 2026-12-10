import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { SettingsForm } from "@/components/settings/settings-form";
import {
  SettingsGroupCard,
  SettingsRow,
} from "@/components/settings/settings-ui";
import {
  allSettingsSections,
  getSettingsSection,
} from "@/lib/settings-sections";

export function generateStaticParams() {
  return allSettingsSections.map(({ slug }) => ({ section: slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/settings/[section]">) {
  const { section } = await params;
  return { title: getSettingsSection(section)?.title ?? "Settings" };
}

export default async function SettingsSectionPage({
  params,
}: PageProps<"/settings/[section]">) {
  const { section: slug } = await params;
  const section = getSettingsSection(slug);
  if (!section) notFound();

  return (
    <div className="space-y-6">
      <Link
        href="/settings"
        className="-ml-1 inline-flex items-center gap-1 text-sm text-muted hover:text-foreground lg:hidden"
      >
        <ChevronLeft className="size-4" />
        All settings
      </Link>

      <div>
        <h2 className="text-xl font-semibold tracking-tight">{section.title}</h2>
        <p className="mt-1 text-sm text-muted">{section.description}</p>
      </div>

      {section.scope === "club" && (
        <p className="rounded-lg bg-surface-raised px-4 py-3 text-sm text-muted">
          These apply to your club. For now they save on this device. Once voting
          is built, changes will follow the club&apos;s settings-change rule.
        </p>
      )}

      {section.cards ? (
        <SettingsForm cards={section.cards} />
      ) : section.planned && section.planned.length > 0 ? (
        <SettingsGroupCard>
          {section.planned.map((item) => (
            <SettingsRow
              key={item.label}
              label={item.label}
              description={item.description}
              control={<Badge>Coming soon</Badge>}
            />
          ))}
        </SettingsGroupCard>
      ) : (
        <div className="rounded-card border border-dashed border-border-strong px-6 py-12 text-center text-sm text-muted">
          Nothing here yet.
        </div>
      )}
    </div>
  );
}
