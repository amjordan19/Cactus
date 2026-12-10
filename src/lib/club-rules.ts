import type { Setting } from "./settings-schema";

/** Yes votes needed for a share-based rule ("75", "majority", "unanimous", …). */
export function yesNeeded(rule: string | undefined, members: number) {
  if (rule === "unanimous") return members;
  if (!rule || rule === "majority") return Math.floor(members / 2) + 1;
  const pct = Number(rule);
  return Number.isFinite(pct) ? Math.max(1, Math.ceil((pct / 100) * members)) : Math.floor(members / 2) + 1;
}

/**
 * Yes votes needed to change a club setting, from the club's own
 * "Settings changes" rule and its approval percentage.
 */
export function settingsChangeNeeded(values: Record<string, string>, members: number) {
  const rule = values["club.settingsChanges"] ?? "match-proposal";
  if (rule === "unanimous") return members;
  if (rule === "any" || rule === "admins") return Math.floor(members / 2) + 1;
  return yesNeeded(values["club.approval"] ?? "75", members);
}

/** Human label of a setting's value, including a custom duration. */
export function valueLabel(s: Setting, value: string, custom?: string) {
  if (s.customDuration && value === s.customDuration.choice) {
    const [h, m] = (custom ?? "1:00").split(":");
    return `${Number(h)} hr ${Number(m)} min`;
  }
  return s.choices.find((c) => c.value === value)?.label ?? value;
}
