"use client";

import { useEffect, useState } from "react";
import { Lock, Vote } from "lucide-react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/cn";
import type { Setting, SettingsCard, ShowIf } from "@/lib/settings-schema";
import { clubSettingsKey, readSaved } from "@/lib/settings-store";
import { addProposal, useLocalData } from "@/lib/local-store";
import { useNow } from "@/lib/vote-sim";
import { settingsChangeNeeded, valueLabel } from "@/lib/club-rules";
import { minStakeToVote, useBooks } from "@/lib/books";
import { barLabel, proposalsToday, rulesOf, tally } from "@/lib/tally";
import { DESCRIPTION_ID, DESCRIPTION_MAX } from "@/components/club/club-preview";

type Values = Record<string, string>;

function visible(showIf: ShowIf | undefined, values: Values, all: Setting[]) {
  if (!showIf) return true;
  const v =
    values[showIf.id] ?? all.find((s) => s.id === showIf.id)?.default ?? "";
  if (showIf.in) return showIf.in.includes(v);
  if (showIf.notIn) return !showIf.notIn.includes(v);
  return true;
}

/**
 * A club's settings, locked. Each one shows its current value; changing it
 * means proposing the change, which the club then votes on. The new value
 * takes effect only when that vote passes.
 */
export function LockedSettings({
  cards,
  club,
}: {
  cards: SettingsCard[];
  club: { slug: string; name: string; members: number };
}) {
  const key = clubSettingsKey(club.slug);
  const [values, setValues] = useState<Values>({});
  const data = useLocalData();
  const now = useNow();
  // Clubs made on this device aren't known at build time: count members from the device.
  const book = useBooks().get(club.slug);
  const members = book?.members.length || club.members;
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setValues(readSaved(key));
  }, [key, data]);

  const all = cards.flatMap((c) => c.settings);
  const pending = new Set(
    data.proposals
      .filter((p) => p.club === club.slug && p.change)
      .filter(
        (p) =>
          tally(p, { slug: club.slug, members, now, mine: data.votes[p.id], myShare: book?.share, canceledAt: data.canceled?.[p.id] })
            .status === "open",
      )
      .map((p) => p.change!.settingId),
  );

  const perDay = rulesOf(club.slug).perDay;
  const limitNote =
    perDay !== null && now && proposalsToday(data.proposals, club.slug, now) >= perDay
      ? "Daily limit reached. Try again tomorrow."
      : undefined;

  return (
    <div className="space-y-8">
      {limitNote && <p className="rounded-xl bg-surface-raised/60 px-4 py-3 text-sm text-muted">{limitNote}</p>}
      {cards.map((card, ci) => (
        <section key={ci} className="space-y-3">
          {(card.title || card.description) && (
            <div>
              {card.title && (
                <h3 className="text-sm font-semibold">{card.title}</h3>
              )}
              {card.description && (
                <p className="mt-0.5 text-sm text-muted">{card.description}</p>
              )}
            </div>
          )}
          <div className="divide-y divide-border rounded-card border border-border bg-surface">
            {card.settings
              .filter((s) => visible(s.showIf, values, all))
              .map((s) => (
                <Row
                  key={s.id}
                  s={s}
                  values={values}
                  club={{ ...club, members }}
                  pending={pending.has(s.id)}
                  limitNote={limitNote}
                />
              ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function Row({
  s,
  values,
  club,
  pending,
  limitNote,
}: {
  s: Setting;
  values: Values;
  club: { slug: string; name: string; members: number };
  pending: boolean;
  limitNote?: string;
}) {
  const router = useRouter();
  const current = values[s.id] ?? s.default;
  const currentLabel = valueLabel(s, current, values[`${s.id}.custom`]);
  const [step, setStep] = useState<"view" | "edit" | "review">("view");
  // Never offer the standing value (a custom duration may be changed to a different custom duration).
  const others = s.choices.filter(
    (c) => c.value !== current || c.value === s.customDuration?.choice,
  );
  const [picked, setPicked] = useState<string | null>(null);
  const next = picked && others.some((c) => c.value === picked) ? picked : (others[0]?.value ?? current);
  const [h, setH] = useState("1");
  const [m, setM] = useState("0");
  const isCustom = s.customDuration && next === s.customDuration.choice;
  const custom = isCustom
    ? `${Math.min(Number(h) || 0, s.customDuration!.maxHours)}:${String(Math.min(Number(m) || 0, 59)).padStart(2, "0")}`
    : undefined;
  const nextLabel = valueLabel(s, next, custom);
  const needed = settingsChangeNeeded(values, club.members);
  const big = rulesOf(club.slug).big;
  const bar = big === "unanimous" ? "unanimous" : rulesOf(club.slug).approval;
  const app = s.choices.find((c) => c.value === next)?.application;
  const same = next === current && (!isCustom || custom === (values[`${s.id}.custom`] ?? "1:00"));

  return (
    <div className={cn("px-5 py-4", s.nested && "bg-surface-raised/50 pl-9")}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium">{s.label}</p>
          {s.description && (
            <p className="mt-0.5 text-sm text-muted">{s.description}</p>
          )}
          <p className="mt-2 flex flex-wrap items-center gap-1.5 text-sm font-semibold">
            <Lock className="size-3.5 shrink-0 text-subtle" />
            {currentLabel}
            {s.id === "club.stakeToVote" && current !== "0" && club.members > 0 && (
              <span className="font-normal text-muted">
                ({(minStakeToVote(club.slug, club.members) * 100).toFixed(1)}% in this club)
              </span>
            )}
            {current === s.default && <span className="rounded-full bg-surface-raised px-2 py-0.5 text-[11px] font-semibold text-muted">Default</span>}
          </p>
        </div>
        {step === "view" &&
          (pending ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-warning/10 px-2.5 py-1 text-xs font-semibold text-warning">
              <Vote className="size-3.5" /> Vote open
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setStep("edit")}
              disabled={!!limitNote}
              title={limitNote}
              className="shrink-0 rounded-full border border-border px-3 py-1.5 text-xs font-semibold whitespace-nowrap hover:bg-surface-raised disabled:opacity-40"
            >
              Propose change
            </button>
          ))}
      </div>

      {step === "edit" && (
        <div className="mt-3 max-w-lg rounded-xl bg-surface-raised/60 p-3">
          <label className="block text-xs font-semibold text-muted">
            Change to
            <select
              value={next}
              onChange={(e) => setPicked(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm font-medium text-foreground"
            >
              {others.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          {isCustom && (
            <div className="mt-2 flex items-center gap-2 text-sm text-muted">
              <input
                type="number"
                min={0}
                max={s.customDuration!.maxHours}
                value={h}
                onChange={(e) => setH(e.target.value)}
                aria-label="Hours"
                className="tabular h-10 w-16 rounded-lg border border-border-strong bg-surface px-2"
              />
              hr
              <input
                type="number"
                min={0}
                max={59}
                step={5}
                value={m}
                onChange={(e) => setM(e.target.value)}
                aria-label="Minutes"
                className="tabular h-10 w-16 rounded-lg border border-border-strong bg-surface px-2"
              />
              min
            </div>
          )}
          {same && (
            <p className="mt-2 text-xs font-medium text-loss">
              That&apos;s already the setting.
            </p>
          )}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setStep("view")}
              className="rounded-full border border-border bg-surface py-2 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => setStep("review")}
              disabled={same}
              className="rounded-full bg-navy py-2 disabled:opacity-40 text-sm font-semibold text-white dark:bg-foreground dark:text-black"
            >
              Review
            </button>
          </div>
        </div>
      )}

      {step === "review" && (
        <div className="mt-3 max-w-lg rounded-xl bg-surface-raised/60 p-3 text-sm">
          <p>
            Propose changing <span className="font-semibold">&ldquo;{s.label}&rdquo;</span>{" "}
            from {currentLabel} to{" "}
            <span className="font-semibold">{nextLabel}</span>?
          </p>
          <p className="mt-1 text-xs text-muted">
            Needs {barLabel(bar).toLowerCase()}.
            {app && " Also needs an approved application."}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setStep("edit")}
              className="rounded-full border border-border bg-surface py-2 text-sm font-semibold"
            >
              Edit
            </button>
            <button
              type="button"
              onClick={() => {
                addProposal({
                  club: club.slug,
                  change: {
                    club: club.slug,
                    settingId: s.id,
                    label: s.label,
                    from: currentLabel,
                    to: nextLabel,
                    value: next,
                    custom,
                  },
                  note: "",
                  yes: 0,
                  no: 0,
                  needed,
                });
                router.push(`/messages/${club.slug}`);
              }}
              className="rounded-full bg-navy py-2 text-sm font-semibold text-white dark:bg-foreground dark:text-black"
            >
              Confirm proposal
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** The club's description. Like its rules, a new one takes a club vote. */
export function DescriptionSetting({ club }: { club: { slug: string; name: string; members: number } }) {
  return <TextRule club={club} id={DESCRIPTION_ID} label="Description" max={DESCRIPTION_MAX} multiline empty="No description yet." />;
}

/** The club's name. Renaming takes a club vote too (a one-person club passes at once). */
export function NameSetting({ club }: { club: { slug: string; name: string; members: number } }) {
  const name = useBooks().get(club.slug)?.name ?? club.name;
  return <TextRule club={club} id="club.name" label="Name" max={40} min={2} current={name} empty="" />;
}

function TextRule({
  club,
  id,
  label,
  max,
  min = 1,
  multiline = false,
  current: fixed,
  empty,
}: {
  club: { slug: string; name: string; members: number };
  id: string;
  label: string;
  max: number;
  min?: number;
  multiline?: boolean;
  current?: string;
  empty: string;
}) {
  const router = useRouter();
  const data = useLocalData();
  const key = clubSettingsKey(club.slug);
  const [values, setValues] = useState<Values>({});
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setValues(readSaved(key));
  }, [key, data]);
  const book = useBooks().get(club.slug);
  const members = book?.members.length || club.members;
  const current = (fixed ?? values[id] ?? "").trim();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState("");
  const next = text.trim();
  const now = useNow();
  const pending = data.proposals.some(
    (p) =>
      p.club === club.slug &&
      p.change?.settingId === id &&
      tally(p, { slug: club.slug, members, now, mine: data.votes[p.id], myShare: book?.share, canceledAt: data.canceled?.[p.id] }).status === "open",
  );

  return (
    <div className="rounded-card border border-border bg-surface px-5 py-4">
      {current ? <p className="text-[15px] whitespace-pre-line">{current}</p> : <p className="text-sm text-muted">{empty}</p>}
      {pending ? (
        <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-warning/10 px-2.5 py-1 text-xs font-semibold text-warning">
          <Vote className="size-3.5" /> Vote open
        </span>
      ) : !editing ? (
        <button
          type="button"
          onClick={() => {
            setText(current);
            setEditing(true);
          }}
          className="mt-3 rounded-full border border-border px-3 py-1.5 text-xs font-semibold hover:bg-surface-raised"
        >
          {current ? "Propose change" : `Propose a ${label.toLowerCase()}`}
        </button>
      ) : (
        <div className="mt-3">
          {multiline ? (
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={max}
              autoFocus
              className="block min-h-24 w-full resize-y rounded-xl border border-border-strong bg-surface px-3.5 py-3 text-[15px] outline-none focus:border-accent"
            />
          ) : (
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={max}
              autoFocus
              aria-label={label}
              className="block h-11 w-full rounded-xl border border-border-strong bg-surface px-3.5 text-[15px] outline-none focus:border-accent"
            />
          )}
          <p className="mt-1 text-xs text-muted">Needs {settingsChangeNeeded(values, members)} of {members} yes.</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setEditing(false)} className="rounded-full border border-border bg-surface py-2 text-sm font-semibold">
              Cancel
            </button>
            <button
              type="button"
              disabled={next.length < min || next === current}
              onClick={() => {
                addProposal({
                  club: club.slug,
                  change: { club: club.slug, settingId: id, label, from: current || "none", to: next, value: next },
                  note: "",
                  yes: 0,
                  no: 0,
                  needed: settingsChangeNeeded(values, members),
                });
                router.push(`/messages/${club.slug}`);
              }}
              className="rounded-full bg-navy py-2 text-sm font-semibold text-white disabled:opacity-40 dark:bg-foreground dark:text-black"
            >
              Propose
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
