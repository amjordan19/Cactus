"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, ChevronDown, ChevronLeft, Globe, Lock, Users } from "lucide-react";
import { cn } from "@/lib/cn";
import { inviteValue, joinRule, minStakeToVote, priceOf } from "@/lib/books";
import { money } from "@/lib/club-server";
import { MoreMenu } from "@/components/social/more-menu";
import { StockLogo } from "@/components/stocks/stock-logo";
import { othersIn, type SampleInvite } from "@/lib/sample-invites";
import { clubSettingsSections } from "@/lib/settings-sections";
import type { Setting, ShowIf } from "@/lib/settings-schema";
import { valueLabel } from "@/lib/club-rules";
import { initialsOf, toneOf } from "@/lib/tones";
import { buildChart } from "@/lib/chart-model";
import type { Account, Timeframe } from "@/lib/sample-market";

const usd = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
const pct = (x: number) => `${(x * 100).toFixed(2)}%`;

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

/** What a club has made since it started: its value against the money put in. */
export function allTimeOf(inv: SampleInvite) {
  const value = inviteValue(inv);
  const known = !inv.server || inv.paidInTotal != null;
  const paidIn = inv.paidInTotal ?? inv.start;
  const gain = known ? value - paidIn : null;
  const ratio = gain != null && paidIn > 0 ? gain / paidIn : null;
  const trades = inv.history?.trades ?? (inv.server ? [] : (inv.trades ?? []).map((t) => ({ symbol: t.symbol, shares: t.shares, price: t.price, t: t.at })));
  const since = inv.since ?? (trades.length ? Math.min(...trades.map((t) => t.t)) : undefined);
  const account: Account | null = inv.history ?? (inv.server ? null : { start: inv.start, trades, deposits: [] });
  return { value, gain, ratio, since, account };
}

const signed = (x: number) => `${x >= 0 ? "+" : "−"}${usd(Math.abs(x))}`;
const signedPct = (x: number) => `${x >= 0 ? "+" : "−"}${(Math.abs(x) * 100).toFixed(2)}%`;

/** "+$1,234.00 (+3.9%)": the all-time change, or nothing while it isn't known. */
export function allTimeLabel(gain: number | null, ratio: number | null) {
  if (gain == null) return null;
  return ratio == null ? signed(gain) : `${signed(gain)} (${signedPct(ratio)})`;
}

/** The club's value since it started, as a small line. Null when too short to draw. */
function lifeLine(account: Account, positions: { symbol: string; shares: number }[], since: number, ratio: number | null) {
  // The shortest range that reaches back to the start.
  const ranges: Timeframe[] = ["1M", "3M", "YTD", "1Y", "5Y"];
  let series = buildChart("5Y", positions, account).series;
  for (const tf of ranges) {
    const s = buildChart(tf, positions, account).series;
    if (s[0].t <= since) {
      series = s;
      break;
    }
  }
  const pts = series.filter((p) => p.t >= since);
  if (pts.length < 3) return null;
  // The path between is approximate: tilt it so it ends at the real all-time change.
  const n = pts.length - 1;
  const lift = ratio != null ? pts[0].v * (1 + ratio) - pts[n].v : 0;
  const vals = pts.map((p, i) => p.v + (lift * i) / n);
  let min = Math.min(...vals);
  let max = Math.max(...vals);
  if (max - min < max * 0.002) {
    const mid = (max + min) / 2;
    min = mid - max * 0.001;
    max = mid + max * 0.001;
  }
  const W = 300;
  const H = 64;
  const line = vals
    .map((v, i) => `${i ? "L" : "M"}${((i / n) * W).toFixed(1)},${(4 + (1 - (v - min) / (max - min)) * (H - 8)).toFixed(1)}`)
    .join("");
  return { line, area: `${line}L${W},${H}L0,${H}Z`, W, H };
}

const usd0 = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
const monthYear = (t: number) => new Date(t).toLocaleDateString("en-US", { month: "short", year: "numeric" });

/** Total value, what it has made all time, and a line of its whole life. */
function AllTime({ inv, holdings, stocks, cash, min }: { inv: SampleInvite; holdings: { symbol: string; shares: number }[]; stocks: number; cash: number; min: number }) {
  const { value, gain, ratio, since, account } = allTimeOf(inv);
  const up = (gain ?? 0) >= 0;
  const shape = account && since != null ? lifeLine(account, holdings, since, ratio) : null;
  const label = value > 0 ? allTimeLabel(gain, ratio) : null;
  const color = up ? "var(--gain)" : "var(--loss)";
  return (
    <section className="mt-4 overflow-hidden rounded-card border border-border bg-surface">
      <div className="px-4 pt-3.5">
        <p className="text-xs text-muted">Total value</p>
        <p className="tabular text-2xl leading-tight font-semibold tracking-tight">{usd(value)}</p>
        {label && (
          <p className={cn("tabular mt-0.5 truncate text-sm font-medium", up ? "text-gain" : "text-loss")}>
            {label} <span className="font-normal text-muted">{since != null ? `since ${monthYear(since)}` : "all time"}</span>
          </p>
        )}
      </div>
      {shape ? (
        <svg viewBox={`0 0 ${shape.W} ${shape.H}`} preserveAspectRatio="none" className="mt-2 block h-12 w-full" aria-hidden>
          <defs>
            <linearGradient id={`life-${inv.slug}`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor={color} stopOpacity="0.16" />
              <stop offset="1" stopColor={color} stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={shape.area} fill={`url(#life-${inv.slug})`} />
          <path d={shape.line} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        </svg>
      ) : (
        <div className="h-3.5" />
      )}
      <dl className="grid grid-cols-3 divide-x divide-border border-t border-border">
        <div className="min-w-0 px-3 py-3 sm:px-4">
          <dt className="truncate text-xs text-muted">Cash</dt>
          <dd className="tabular mt-0.5 truncate text-sm font-semibold">{usd0(cash)}</dd>
        </div>
        <div className="min-w-0 px-3 py-3 sm:px-4">
          <dt className="truncate text-xs text-muted">Stocks</dt>
          <dd className="tabular mt-0.5 text-sm font-semibold">{stocks}</dd>
        </div>
        <div className="min-w-0 px-3 py-3 sm:px-4">
          <dt className="truncate text-xs text-muted">Stake to vote</dt>
          <dd className="tabular mt-0.5 text-sm font-semibold">{min > 0 ? pct(min) : "Any"}</dd>
        </div>
      </dl>
    </section>
  );
}

type Col = "name" | "worth" | "mix";

type Sort = { col: Col; desc: boolean };

function Head({ col, label, sort, onTap, className }: { col: Col; label: string; sort: Sort; onTap: (c: Col) => void; className?: string }) {
  const on = sort.col === col;
  const Arrow = sort.desc ? ArrowDown : ArrowUp;
  return (
    <button
      type="button"
      onClick={() => onTap(col)}
      aria-label={`Sort by ${label}`}
      className={cn("flex items-center gap-0.5 text-xs font-semibold whitespace-nowrap", on ? "text-foreground" : "text-muted hover:text-foreground", className)}
    >
      {label}
      {on && <Arrow className="size-3" />}
    </button>
  );
}

/**
 * The club's stocks as columns, like the stock lists in Search. Tap a
 * column's title to sort by it; tap it again to flip the order.
 */
function HoldingsTable({ rows }: { rows: { symbol: string; shares: number; worth: number }[] }) {
  const [sort, setSort] = useState<Sort>({ col: "mix", desc: true });
  const total = rows.reduce((v, r) => v + r.worth, 0);
  const list = rows.map((r) => ({ ...r, mix: total > 0 ? r.worth / total : 0 }));
  const key = (r: (typeof list)[number]) => (sort.col === "worth" ? r.worth : r.mix);
  const sorted = [...list].sort((a, b) => {
    if (sort.col === "name") return sort.desc ? b.symbol.localeCompare(a.symbol) : a.symbol.localeCompare(b.symbol);
    const d = key(a) - key(b);
    return sort.desc ? -d : d;
  });
  // First tap: names A–Z, numbers biggest first. Next tap flips it.
  const tap = (col: Col) => setSort((s) => (s.col === col ? { col, desc: !s.desc } : { col, desc: col !== "name" }));
  const grid = "grid-cols-[minmax(0,1fr)_92px_76px] sm:grid-cols-[minmax(0,1fr)_120px_90px]";
  if (!rows.length) return <p className="rounded-card border border-dashed border-border px-4 py-5 text-center text-sm text-muted">No stocks yet.</p>;
  return (
    <div className="overflow-hidden rounded-card border border-border bg-surface">
      <div className={cn("grid items-center gap-1.5 border-b border-border bg-surface-raised/40 px-3.5 py-2.5 sm:px-4", grid)}>
        <Head col="name" label="Stock" sort={sort} onTap={tap} />
        <Head col="worth" label="Value" sort={sort} onTap={tap} className="justify-end" />
        <Head col="mix" label="% of stocks" sort={sort} onTap={tap} className="justify-end" />
      </div>
      <ul className="divide-y divide-border">
        {sorted.map((r) => {
          return (
            <li key={r.symbol}>
              <Link href={`/stocks/${r.symbol}`} className={cn("grid items-center gap-1.5 px-3.5 py-2.5 transition-colors hover:bg-surface-raised/60 sm:px-4", grid)}>
                <span className="flex min-w-0 items-center gap-2">
                  <StockLogo symbol={r.symbol} className="size-7 shrink-0 sm:size-8" />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold">{r.symbol}</span>
                    <span className="tabular block truncate text-xs text-muted">{+r.shares.toFixed(4)} shares</span>
                  </span>
                </span>
                <span className="tabular text-right text-[13px] text-muted sm:text-sm">{usd(r.worth)}</span>
                <span className="tabular text-right text-sm font-semibold">{pct(r.mix)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Section({ title, aside, children }: { title: string; aside?: string; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <h2 className="text-base font-semibold tracking-tight">{title}</h2>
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
  const about = (settings[DESCRIPTION_ID] ?? "").trim() || inv.blurb;
  const privacy = settings["club.visibility"] ?? "public-request";
  const min = value > 0 ? minStakeToVote(inv.slug, members.length + 1) : 0;
  const all = clubSettingsSections.flatMap((s) => (s.cards ?? []).flatMap((c) => c.settings));

  return (
    <div className="max-w-2xl pb-4">
      <button type="button" onClick={onBack} className="-ml-1 mb-4 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-foreground">
        <ChevronLeft className="size-4" />
        Join a club
      </button>

      <header className="flex items-center gap-3">
        <span className={cn("flex size-12 shrink-0 items-center justify-center rounded-xl text-base font-semibold", toneOf(inv.name))}>{initialsOf(inv.name)}</span>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-2xl leading-tight font-semibold tracking-tight sm:text-3xl">{inv.name}</h1>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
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
        {money.live() && <MoreMenu kind="club" target={inv.code} />}
      </header>
      {about && <p className="mt-3 text-[15px] leading-snug whitespace-pre-line">{about}</p>}

      <AllTime inv={inv} holdings={rows.map((r) => ({ symbol: r.symbol, shares: r.shares }))} stocks={rows.length} cash={cash} min={min} />

      <div className="mt-6 space-y-6">
        <Section title="Holdings">
          <HoldingsTable rows={rows} />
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
            {clubSettingsSections.map((sec) => {
              const list = (sec.cards ?? []).flatMap((c) => c.settings).filter((s) => visible(s.showIf, settings, all));
              return (
                <details key={sec.slug} className="group">
                  <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
                    <sec.icon className="size-5 shrink-0 text-subtle" />
                    <span className="flex-1 text-sm font-semibold">{sec.title}</span>
                    <ChevronDown className="size-4 shrink-0 text-subtle transition-transform group-open:rotate-180" />
                  </summary>
                  <dl className="divide-y divide-border border-t border-border bg-surface-raised/40">
                    {list.map((s) => (
                      <div key={s.id} className={cn("flex items-baseline justify-between gap-3 px-4 py-2", s.nested && "pl-8")}>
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

      <div className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-20 mt-6 bg-background pt-1 pb-5 before:pointer-events-none before:absolute before:inset-x-0 before:-top-6 before:h-6 before:bg-linear-to-t before:from-background before:to-transparent lg:bottom-0 lg:pb-8">
        <button type="button" onClick={onJoin} className="w-full rounded-full bg-accent py-3.5 text-[15px] font-semibold text-accent-foreground shadow-lg">
          {rule.open ? "Join club" : "Request to join"}
        </button>
      </div>
    </div>
  );
}
