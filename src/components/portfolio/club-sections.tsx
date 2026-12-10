import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SectionTitle } from "./sections";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

const avatarTones = ["bg-navy dark:bg-surface-hover", "bg-[#2f6f4f]", "bg-[#8a3b52]", "bg-[#4f5bd5]", "bg-[#b45309]"];

/** Stacked member avatars with names. */
export function Members({ name, members }: { name: string; members: string[] }) {
  return (
    <section>
      <SectionTitle aside={`${members.length} members`}>{name}</SectionTitle>
      <div className="flex items-center gap-3 rounded-card border border-border bg-surface px-5 py-4">
        <div className="flex -space-x-2">
          {members.map((m, i) => (
            <span
              key={m}
              title={m}
              className={`flex size-9 items-center justify-center rounded-full text-xs font-semibold text-white ring-2 ring-surface ${avatarTones[i % avatarTones.length]}`}
            >
              {m === "You" ? "Me" : m[0]}
            </span>
          ))}
        </div>
        <p className="min-w-0 truncate text-sm text-muted">{members.join(", ")}</p>
      </div>
    </section>
  );
}

/** The live vote: what's proposed, the tally against the majority line, and Yes/No. */
export function ProposalCard({
  p,
}: {
  p: {
    action: "Buy" | "Sell";
    symbol: string;
    shares: number;
    price: number;
    proposer: string;
    note: string;
    yes: number;
    no: number;
    needed: number;
    closesIn: string;
  };
}) {
  const total = 5;
  return (
    <section>
      <SectionTitle aside={p.closesIn}>Open vote</SectionTitle>
      <div className="rounded-card border border-border bg-surface p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-base font-semibold">
              {p.action} {p.shares} {p.symbol}
            </p>
            <p className="tabular text-sm text-muted">
              About {usd.format(p.shares * p.price)} · proposed by {p.proposer}
            </p>
          </div>
          <span className="rounded-full bg-gain/10 px-2.5 py-1 text-xs font-semibold text-gain">
            {p.action}
          </span>
        </div>
        <p className="mt-3 text-sm">&ldquo;{p.note}&rdquo;</p>

        <div className="mt-4">
          <div className="relative flex h-2 overflow-hidden rounded-full bg-surface-raised">
            <span className="bg-gain" style={{ width: `${(p.yes / total) * 100}%` }} />
            <span className="bg-loss" style={{ width: `${(p.no / total) * 100}%` }} />
            <span
              className="absolute inset-y-0 w-0.5 bg-foreground"
              style={{ left: `${(p.needed / total) * 100}%` }}
              aria-hidden="true"
            />
          </div>
          <p className="tabular mt-2 text-xs text-muted">
            {p.yes} yes · {p.no} no · {total - p.yes - p.no} to vote · {p.needed} yes votes pass it
          </p>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          {/* Voting is wired up in the proposals step; these are preview only. */}
          <Button variant="secondary" title="Voting arrives in a later update">
            <X className="size-4" />
            Vote no
          </Button>
          <Button variant="gain" title="Voting arrives in a later update">
            <Check className="size-4" />
            Vote yes
          </Button>
        </div>
      </div>
    </section>
  );
}
