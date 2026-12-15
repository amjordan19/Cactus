import { ScrollText } from "lucide-react";
import { CLUB_RULES } from "@/lib/settings-schema";

/** The rules every club follows. Read-only: they aren't settings. */
export function ClubRulesList({ compact = false }: { compact?: boolean }) {
  const list = (
    <ul className={`${compact ? "mt-2" : ""} divide-y divide-border rounded-card border border-border bg-surface`}>
      {CLUB_RULES.map((r) => (
        <li key={r.title} className="px-5 py-3.5">
          <p className="text-sm font-medium">{r.title}</p>
          <p className="mt-0.5 text-sm text-muted">{r.text}</p>
        </li>
      ))}
    </ul>
  );
  if (compact)
    return (
      <details className="group">
        <summary className="cursor-pointer list-none text-sm font-medium">
          Rules for every club <span className="font-normal text-muted">({CLUB_RULES.length}, can&apos;t be changed)</span>
          <span className="ml-1 text-xs text-accent group-open:hidden">Show</span>
        </summary>
        {list}
      </details>
    );
  return (
    <section>
      <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
        <ScrollText className="size-5 text-subtle" />
        Rules for every club
      </h2>
      <p className="mt-1 mb-5 text-sm text-muted">These apply to every club on Cactus and can&apos;t be changed.</p>
      {list}
    </section>
  );
}
