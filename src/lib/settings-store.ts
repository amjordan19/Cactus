import { STORAGE_KEY } from "./settings-schema";

/** Saved setting choices, keyed by setting id. Browser-only for now. */
export function readSaved(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
  } catch {
    return {};
  }
}

export function writeSaved(values: Record<string, string>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(values));
  } catch {
    // Storage can be unavailable (private mode); choices then last for the visit.
  }
}

/** Mode and colorblind filter are applied as attributes on <html>. */
export function applyVisualSettings(values: Record<string, string>) {
  const root = document.documentElement;
  root.dataset.theme = values["me.mode"] === "dark" ? "dark" : "light";
  root.dataset.colorblind = values["me.colorblind"] === "on" ? "on" : "off";
  // Club chat: hide proposal and vote cards when "Proposals in chat" is off.
  root.dataset.chatProposals = values["club.chat.proposals"] === "no" ? "no" : "yes";
}

/**
 * Inline script for <head>: applies saved mode and filter before first paint,
 * so a dark-mode user never sees a flash of the light theme.
 */
export const visualBootScript = `try{var v=JSON.parse(localStorage.getItem(${JSON.stringify(
  STORAGE_KEY,
)})||"{}");var r=document.documentElement;r.dataset.theme=v["me.mode"]==="dark"?"dark":"light";r.dataset.colorblind=v["me.colorblind"]==="on"?"on":"off";r.dataset.chatProposals=v["club.chat.proposals"]==="no"?"no":"yes"}catch(e){}`;
