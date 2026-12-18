import { STORAGE_KEY } from "./settings-schema";

/** Saved setting choices, keyed by setting id. Browser-only for now. */
export function readSaved(key: string = STORAGE_KEY): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "{}");
  } catch {
    return {};
  }
}

/** Fired on window whenever saved settings change in this tab. */
export const SETTINGS_EVENT = "cactus-settings";

export function writeSaved(values: Record<string, string>, key: string = STORAGE_KEY) {
  try {
    localStorage.setItem(key, JSON.stringify(values));
  } catch {
    // Storage can be unavailable (private mode); choices then last for the visit.
  }
  window.dispatchEvent(new Event(SETTINGS_EVENT));
}

/** Mode and colorblind filter are applied as attributes on <html>. */
export function applyVisualSettings(values: Record<string, string>) {
  const root = document.documentElement;
  root.dataset.theme = ["dark", "desert"].includes(values["me.mode"]) ? values["me.mode"] : "light";
  root.dataset.colorblind = values["me.colorblind"] === "on" ? "on" : "off";
  // A fresh tag (not an edited one) is what iPhone notices.
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.remove());
  const meta = document.createElement("meta");
  meta.name = "theme-color";
  meta.content = THEME_BARS[root.dataset.theme];
  document.head.appendChild(meta);
}

/** Status bar tint on phones (theme-color), matching each theme's background. */
const THEME_BARS: Record<string, string> = { light: "#ffffff", dark: "#000000", desert: "#f6ecd9" };

/**
 * Inline script for <head>: applies saved mode and filter before first paint,
 * so a dark-mode user never sees a flash of the light theme.
 */
export const visualBootScript = `try{var v=JSON.parse(localStorage.getItem(${JSON.stringify(
  STORAGE_KEY,
)})||"{}");var r=document.documentElement;r.dataset.theme=["dark","desert"].indexOf(v["me.mode"])>=0?v["me.mode"]:"light";r.dataset.colorblind=v["me.colorblind"]==="on"?"on":"off";var m=document.querySelector('meta[name="theme-color"]');if(!m){m=document.createElement("meta");m.name="theme-color";document.head.appendChild(m)}m.setAttribute("content",${JSON.stringify(THEME_BARS)}[r.dataset.theme])}catch(e){}`;

/** Each club keeps its own settings, saved under its own key. */
export const clubSettingsKey = (slug: string) => `cactus.club.${slug}.v1`;

/** Writes a club setting that a passed vote changed. */
export function applyClubSetting(slug: string, id: string, value: string, custom?: string) {
  const key = clubSettingsKey(slug);
  const cur = readSaved(key);
  if (cur[id] === value && (custom === undefined || cur[`${id}.custom`] === custom)) return;
  writeSaved({ ...cur, [id]: value, ...(custom !== undefined ? { [`${id}.custom`]: custom } : {}) }, key);
}
