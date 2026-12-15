"use client";

import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  STORAGE_KEY,
  type Setting,
  type SettingsCard,
  type ShowIf,
} from "@/lib/settings-schema";
import { applyVisualSettings, readSaved, writeSaved } from "@/lib/settings-store";

type Values = Record<string, string>;

function visible(showIf: ShowIf | undefined, values: Values, all: Setting[]) {
  if (!showIf) return true;
  const v = values[showIf.id] ?? all.find((s) => s.id === showIf.id)?.default ?? "";
  if (showIf.in) return showIf.in.includes(v);
  if (showIf.notIn) return !showIf.notIn.includes(v);
  return true;
}

/**
 * Renders settings cards from the schema. Every control is a native select
 * (or number inputs for a custom duration), saved to localStorage on change.
 *
 * data-* attributes mirror the logic for the standalone mockup; keep them.
 */
export function SettingsForm({
  cards,
  storageKey = STORAGE_KEY,
  onChange,
}: {
  cards: SettingsCard[];
  storageKey?: string;
  /** Called with every saved value after a change. */
  onChange?: (values: Values) => void;
}) {
  const all = cards.flatMap((c) => c.settings);
  const [values, setValues] = useState<Values>({});

  useEffect(() => {
    // Load saved choices after hydration so server and client HTML match.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setValues(readSaved(storageKey));
  }, [storageKey]);

  function set(id: string, value: string) {
    const next = { ...readSaved(storageKey), [id]: value };
    writeSaved(next, storageKey);
    setValues(next);
    onChange?.(next);
    if (storageKey === STORAGE_KEY) applyVisualSettings(next);
  }

  return (
    <div className="space-y-8" data-settings-form={storageKey}>
      {cards.map((card, ci) => (
        <section key={ci} className="space-y-3">
          {(card.title || card.description) && (
            <div>
              {card.title && <h3 className="text-sm font-semibold">{card.title}</h3>}
              {card.description && <p className="mt-0.5 text-sm text-muted">{card.description}</p>}
            </div>
          )}
          <div className="divide-y divide-border rounded-card border border-border bg-surface">
            {card.settings.map((s) => (
              <SettingRow
                key={s.id}
                s={s}
                value={values[s.id] ?? s.default}
                custom={values[`${s.id}.custom`]}
                shown={visible(s.showIf, values, all)}
                onChange={set}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function SettingRow({
  s,
  value,
  custom,
  shown,
  onChange,
}: {
  s: Setting;
  value: string;
  custom?: string;
  shown: boolean;
  onChange: (id: string, value: string) => void;
}) {
  const selected = s.choices.find((c) => c.value === value) ?? s.choices[0];
  const appValues = s.choices.filter((c) => c.application).map((c) => c.value);
  const [h, m] = (custom ?? "1:00").split(":");

  return (
    <div
      data-row={s.id}
      data-show-if={s.showIf ? JSON.stringify(s.showIf) : undefined}
      className={cn(
        "flex flex-col gap-3 px-5 py-4",
        s.nested && "bg-surface-raised/50 pl-9",
        !shown && "hidden",
      )}
    >
      <div className="min-w-0">
        <label htmlFor={s.id} className="text-sm font-medium">
          {s.label}
        </label>
        {selected.value === s.default && <span className="ml-2 rounded-full bg-surface-raised px-2 py-0.5 text-[11px] font-semibold text-muted">Default</span>}
        {s.description && <p className="mt-0.5 text-sm text-muted">{s.description}</p>}
        {s.notes && (
          <ul className="mt-2 space-y-1">
            {s.notes.map((n) => (
              <li key={n} className="flex gap-2 text-xs leading-relaxed text-subtle">
                <span aria-hidden="true">•</span>
                <span>{n}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="w-full max-w-lg">
        <div className="relative">
          <select
            id={s.id}
            data-setting={s.id}
            data-default={s.default}
            value={selected.value}
            onChange={(e) => onChange(s.id, e.target.value)}
            className="h-11 w-full appearance-none rounded-lg border border-border-strong bg-surface pr-9 pl-3 text-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {s.choices.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-subtle" />
        </div>

        {s.customDuration && (
          <div
            data-custom-for={s.id}
            data-custom-choice={s.customDuration.choice}
            className={cn(
              "mt-2 flex items-center gap-2",
              value !== s.customDuration.choice && "hidden",
            )}
          >
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={s.customDuration.maxHours}
              aria-label="Hours"
              data-custom-part="h"
              value={h}
              onChange={(e) => {
                const hh = Math.min(s.customDuration!.maxHours, Math.max(0, Number(e.target.value) || 0));
                const mm = hh === s.customDuration!.maxHours ? 0 : Number(m) || 0;
                onChange(`${s.id}.custom`, `${hh}:${String(mm).padStart(2, "0")}`);
              }}
              className="tabular h-11 w-20 rounded-lg border border-border-strong bg-surface px-3 text-base"
            />
            <span className="text-sm text-muted">hr</span>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={59}
              step={5}
              aria-label="Minutes"
              data-custom-part="m"
              value={m}
              onChange={(e) => {
                const hh = Number(h) || 0;
                const mm = hh >= s.customDuration!.maxHours ? 0 : Math.min(59, Math.max(0, Number(e.target.value) || 0));
                onChange(`${s.id}.custom`, `${hh}:${String(mm).padStart(2, "0")}`);
              }}
              className="tabular h-11 w-20 rounded-lg border border-border-strong bg-surface px-3 text-base"
            />
            <span className="text-sm text-muted">min</span>
          </div>
        )}

        {appValues.length > 0 && (
          <p
            data-app-for={s.id}
            data-app-values={JSON.stringify(appValues)}
            className={cn("mt-2 text-xs text-warning", !appValues.includes(value) && "hidden")}
          >
            Needs an approved application before it takes effect.
          </p>
        )}
      </div>
    </div>
  );
}
