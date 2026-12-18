"use client";

import { ChevronDown, ChevronLeft, Globe, Lock, Users } from "lucide-react";
import { cn } from "@/lib/cn";
import { inviteValue, joinRule, minStakeToVote, priceOf } from "@/lib/books";
import { StockLogo } from "@/components/stocks/stock-logo";
import { othersIn, type SampleInvite } from "@/lib/sample-invites";
import { clubSettingsSections } from "@/lib/settings-sections";
import type { Setting, ShowIf } from "@/lib/settings-schema";
import { valueLabel } from "@/lib/club-rules";
import { initialsOf, toneOf } from "@/lib/tones";

const usd = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
const pct = (x: number) => `${(x * 100).toFixed(x > 0 && x < 0.1 ? 1 : 0)}%`;

/** The club's own description, kept with its rules. */
export const DESCRIPTION_ID = "club.description";
export const DESCRIPTION_MAX = 280;

function visible(showIf: ShowIf | undefined, values: Record<string, string>, all: Setting[]) {
  if (!showIf) return true;
  const v = values[showIf.id] ?? all.find((s) => s.id === showIf.id)?.default ?? "";
  if (showIf.in) return showIf.in.includes(v);
  if (showIf.notIn) return !showIf.notIn.includes(v);
  return true;
}

/** Each stock the club holds and its cash, largest first, with its part of the club. */
export function holdingsOf(inv: SampleInvite, value: number) {
  const held = new Map<string, number>();
  for (const t of inv.trades ?? []) held.set(t.symbol, (held.get(t.symbol) ?? 0) + t.shares);
  const rows = [...held].filter(([, n]) => n > 1e-6).map(([symbol, shares]) => ({ symbol, shares, worth: shares * priceOf(symbol) }));
  rows.sort((a, b) => b.worth - a.worth);
  const cash = Math.max(0, value - rows.reduce((v, r) => v + r.worth, 0));
  return { rows, cash };
}

function Section({ title, aside, children }: { title: string; aside?: string; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        {aside && <span className="text-sm text-muted">{aside}</span>}
      </div>
      {children}
    </section>
  );
}

/**
 * A club as someone thinking of joining sees it: what it's about, what it
 * holds, who's in it and every rule it runs by. Join opens the amount step.
 */
export function ClubPreview({
  inv,
  settings,
  onBack,
  onJoin,
}: {
  inv: SampleInvite;
  settings: Record<string, string>;
  onBack: () => void;
  onJoin: () => void;
}) {
  const value = inviteValue(inv);
  const members = othersIn(inv);
  const rule = joinRule(inv.slug, members.length);
  const { rows, cash } = holdingsOf(inv, value);
  const part = (x: number) => (value > 0 ? x / value : 0);
  const about = (settings[DESCRIPTION_ID] ?? "").trim() || inv.blurb;
  const privacy = settings["club.visibility"] ?? "public-request";
  const min = minStakeToVote(inv.slug, members.length + 1);
  const all = clubSettingsSections.flatMap((s) => (s.cards ?? []).flatMap((c) => c.settings));

  return (
    <div className="max-w-2xl">
      <button type="button" onClick={onBack} className="-ml-1 mb-6 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-foreground">
        <ChevronLeft className="size-4" />
        Join a club
      </button>

      <header className="flex items-start gap-4">
        <span className={cn("flex size-14 shrink-0 items-center justify-center rounded-2xl text-lg font-semibold", toneOf(inv.name))}>{initialsOf(inv.name)}</span>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-2xl font-semibold tracking-tight sm:text-3xl">{inv.name}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <Users className="size-3.5" />
              {members.length} {members.length === 1 ? "member" : "members"}
            </span>
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              {privacy === "invite-only" ? <Lock className="size-3.5" /> : <Globe className="size-3.5" />}
              {rule.open ? "Anyone can join" : privacy === "invite-only" ? "Invite only" : "Request to join"}
            </span>
          </p>
        </div>
      </header>
      {about && <p className="mt-5 text-[15px] leading-relaxed whitespace-pre-line">{about}</p>}

      <dl className="mt-6 grid grid-cols-3 divide-x divide-border rounded-card border border-border bg-surface">
        <div className="min-w-0 px-3 py-3 sm:px-4">
          <dt className="truncate text-xs text-muted">Club value</dt>
          <dd className="tabular mt-0.5 truncate font-semibold">{new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value)}</dd>
        </div>
        <div className="min-w-0 px-3 py-3 sm:px-4">
          <dt className="text-xs text-muted">Stocks</dt>
          <dd className="tabular mt-0.5 font-semibold">{rows.length}</dd>
        </div>
        <div className="min-w-0 px-3 py-3 sm:px-4">
          <dt className="truncate text-xs text-muted">Stake to vote</dt>
          <dd className="tabular mt-0.5 font-semibold">{min > 0 ? pct(min) : "Any"}</dd>
        </div>
      </dl>

      <div className="mt-10 space-y-10">
        <Section title="Holdings">
          <ul className="divide-y divide-border rounded-card border border-border bg-surface">
            {rows.map((r) => (
              <li key={r.symbol} className="flex items-center gap-3 px-4 py-3">
                <StockLogo symbol={r.symbol} className="size-9 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{r.symbol}</p>
                  <p className="tabular text-xs text-muted">{+r.shares.toFixed(4)} shares</p>
                </div>
                <div className="w-24 text-right">
                  <p className="tabular text-sm">{usd(r.worth)}</p>
                  <div className="mt-1.5 flex items-center justify-end gap-2">
                    <span className="h-1 w-10 overflow-hidden rounded-full bg-surface-raised">
                      <span className="block h-full rounded-full bg-gain" style={{ width: `${part(r.worth) * 100}%` }} />
                    </span>
                    <span className="tabular w-8 text-xs text-muted">{pct(part(r.worth))}</span>
                  </div>
                </div>
              </li>
            ))}
            <li className="flex items-center gap-3 px-4 py-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-raised text-sm font-semibold text-muted">$</span>
              <p className="min-w-0 flex-1 text-sm font-semibold">Cash</p>
              <div className="w-24 text-right">
                <p className="tabular text-sm">{usd(cash)}</p>
                <div className="mt-1.5 flex items-center justify-end gap-2">
                  <span className="h-1 w-10 overflow-hidden rounded-full bg-surface-raised">
                    <span className="block h-full rounded-full bg-subtle" style={{ width: `${part(cash) * 100}%` }} />
                  </span>
                  <span className="tabular w-8 text-xs text-muted">{pct(part(cash))}</span>
                </div>
              </div>
            </li>
          </ul>
        </Section>

        <Section title="Members">
          <ul className="flex flex-wrap gap-2">
            {members.map((m) => (
              <li key={m} className="inline-flex items-center gap-2 rounded-full border border-border bg-surface py-1 pr-3.5 pl-1">
                <span className={cn("flex size-7 items-center justify-center rounded-full text-[11px] font-semibold", toneOf(m))}>{initialsOf(m)}</span>
                <span className="text-sm font-medium">{m}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Club rules">
          <div className="divide-y divide-border rounded-card border border-border bg-surface">
            {clubSettingsSections.map((sec, i) => {
              const list = (sec.cards ?? []).flatMap((c) => c.settings).filter((s) => visible(s.showIf, settings, all));
              return (
                <details key={sec.slug} open={i === 0} className="group">
                  <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3.5 [&::-webkit-details-marker]:hidden">
                    <sec.icon className="size-5 shrink-0 text-subtle" />
                    <span className="flex-1 text-sm font-semibold">{sec.title}</span>
                    <ChevronDown className="size-4 shrink-0 text-subtle transition-transform group-open:rotate-180" />
                  </summary>
                  <dl className="divide-y divide-border border-t border-border bg-surface-raised/40">
                    {list.map((s) => (
                      <div key={s.id} className={cn("flex items-baseline justify-between gap-3 px-4 py-2.5", s.nested && "pl-8")}>
                        <dt className="min-w-0 truncate text-sm text-muted">{s.label}</dt>
                        <dd className="shrink-0 text-right text-sm font-medium whitespace-nowrap">{valueLabel(s, settings[s.id] ?? s.default, settings[`${s.id}.custom`])}</dd>
                      </div>
                    ))}
                  </dl>
                </details>
              );
            })}
          </div>
        </Section>
      </div>

      <div className="sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-20 mt-10 lg:bottom-8">
        <button type="button" onClick={onJoin} className="w-full rounded-full bg-accent py-3.5 text-[15px] font-semibold text-accent-foreground shadow-lg">
          {rule.open ? "Join club" : "Request to join"}
        </button>
      </div>
    </div>
  );
}
