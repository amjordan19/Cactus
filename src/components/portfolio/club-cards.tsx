import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { clubSummary, type Club } from "@/lib/sample-portfolio";
import type { Account } from "@/lib/sample-market";

/** What a club card needs: a sample club or one from your books. */
type ClubLike = Pick<Club, "slug" | "name" | "members" | "holdings" | "cash"> & { openVotes?: number; dayChange?: number; account?: Account };
import { Spark } from "./sections";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

function Change({ up, pct }: { up: boolean; pct: number }) {
  return (
    <span
      className={cn(
        "tabular inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-semibold",
        up ? "bg-gain/10 text-gain" : "bg-loss/10 text-loss",
      )}
    >
      {up ? "▲" : "▼"} {Math.abs(pct).toFixed(2)}%
    </span>
  );
}

/** Full card on the Clubs page: name, members, value, today's move, chart. */
export function ClubCard({ club }: { club: ClubLike }) {
  const s = clubSummary(club);
  return (
    <Link
      href={`/clubs/${club.slug}`}
      className="group flex flex-col rounded-card border border-border bg-surface p-5 transition-colors hover:border-border-strong hover:bg-surface-raised/40"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-base font-semibold">{club.name}</p>
          <p className="text-sm text-muted">
            {club.members.length} {club.members.length === 1 ? "member" : "members"}
            {!!club.openVotes && (
              <span className="text-foreground">
                {" "}· {club.openVotes} open {club.openVotes === 1 ? "vote" : "votes"}
              </span>
            )}
          </p>
        </div>
        <ChevronRight className="mt-0.5 size-5 shrink-0 text-subtle transition-transform group-hover:translate-x-0.5" />
      </div>
      <Spark values={s.spark} up={s.up} className="mt-5 h-14 w-full" />
      <div className="mt-4 flex items-end justify-between gap-3">
        <p className="tabular text-xl font-semibold tracking-tight">{usd.format(s.total)}</p>
        <div className="text-right">
          <Change up={s.up} pct={s.totalPct} />
          <p className="mt-1 text-xs text-muted">Today</p>
        </div>
      </div>
    </Link>
  );
}

/** Compact tile for the home page: name, value, today's move, mini chart. */
export function ClubTile({ club }: { club: ClubLike }) {
  const s = clubSummary(club);
  return (
    <Link
      href={`/clubs/${club.slug}`}
      className="flex w-60 shrink-0 snap-start flex-col rounded-card border border-border bg-surface p-4 transition-colors hover:border-border-strong sm:w-auto"
    >
      <p className="truncate text-sm font-semibold">{club.name}</p>
      <div className="mt-3 flex items-end justify-between gap-3">
        <div>
          <p className="tabular text-base font-semibold">{usd.format(s.total)}</p>
          <Change up={s.up} pct={s.totalPct} />
        </div>
        <Spark values={s.spark} up={s.up} className="h-9 w-20" />
      </div>
    </Link>
  );
}
