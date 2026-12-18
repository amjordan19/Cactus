import Link from "next/link";
import { settingsGroups } from "@/lib/settings-sections";

export const metadata = { title: "Settings" };

/** Desktop overview. On phones the section list in the layout is the page. */
export default function SettingsIndexPage() {
  return (
    <div className="hidden gap-4 sm:grid-cols-2 lg:grid">
      {settingsGroups
        .flatMap((g) => g.sections)
        .map(({ slug, title, description, icon: Icon }) => (
          <Link
            key={slug}
            href={`/settings/${slug}`}
            className="group rounded-card border border-border bg-surface p-5 transition-colors hover:border-border-strong hover:bg-surface-raised"
          >
            <Icon className="size-5 text-subtle transition-colors group-hover:text-accent" />
            <p className="mt-3 text-sm font-semibold">{title}</p>
            {description && <p className="mt-1 text-sm text-muted">{description}</p>}
          </Link>
        ))}
    </div>
  );
}
