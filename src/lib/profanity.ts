"use client";

import { useSyncExternalStore } from "react";
import { STORAGE_KEY } from "./settings-schema";
import { SETTINGS_EVENT } from "./settings-store";

/**
 * "Hide profanity" (me.chat.profanity, on by default). Swear words are shown
 * as their first letter plus stars ("s***"), in chats, posts and comments.
 * Only what you see changes: the message itself is stored as written.
 *
 * Each root matches its common disguises: letters swapped for look-alikes
 * (sh1t, $hit, @ss), stretched letters (fuuuck) and dots or dashes between
 * letters (f.u.c.k). Roots marked `whole` only match as a whole word, so
 * "class", "cocktail", "Dickens" and "Scunthorpe" are left alone.
 */
const ROOTS: { w: string; whole?: boolean }[] = [
  { w: "fuck" },
  { w: "fuk", whole: true },
  { w: "fck", whole: true },
  { w: "fuq", whole: true },
  { w: "motherfuck" },
  { w: "shit" },
  { w: "bullshit" },
  { w: "bitch" },
  { w: "bastard" },
  { w: "asshole" },
  { w: "ass", whole: true },
  { w: "asses", whole: true },
  { w: "jackass" },
  { w: "dumbass" },
  { w: "badass" },
  { w: "arse", whole: true },
  { w: "damn", whole: true },
  { w: "goddamn" },
  { w: "dick", whole: true },
  { w: "dickhead" },
  { w: "dicks", whole: true },
  { w: "cock", whole: true },
  { w: "cocks", whole: true },
  { w: "cocksucker" },
  { w: "cunt" },
  { w: "pussy" },
  { w: "pussies" },
  { w: "piss" },
  { w: "prick", whole: true },
  { w: "pricks", whole: true },
  { w: "slut" },
  { w: "whore" },
  { w: "twat" },
  { w: "wanker" },
  { w: "douche" },
  { w: "bollocks" },
  { w: "crap", whole: true },
  { w: "crappy", whole: true },
  { w: "retard" },
  { w: "fag", whole: true },
  { w: "fags", whole: true },
  { w: "faggot" },
  { w: "nigger" },
  { w: "nigga" },
  { w: "spic", whole: true },
  { w: "chink", whole: true },
  { w: "kike", whole: true },
  { w: "wtf", whole: true },
  { w: "stfu", whole: true },
];

/** Look-alike characters for each letter. */
const LOOKS: Record<string, string> = {
  a: "a@4",
  b: "b8",
  c: "c(k",
  e: "e3",
  g: "g9",
  i: "i1!l|",
  l: "l1|",
  o: "o0",
  s: "s$5z",
  t: "t7+",
  u: "uvµ",
  k: "kc",
};

const esc = (s: string) => s.replace(/[-\\^\]]/g, "\\$&");
const SEP = "[._\\-*]?";

function rootPattern(word: string) {
  return [...word].map((ch) => `[${esc(LOOKS[ch] ?? ch)}]+`).join(SEP);
}

/** Word endings a root can carry ("fucking", "shitty", "bitches"). */
const ENDINGS = "(?:[a-z@$0-9]*)";

const BAD = new RegExp(
  ROOTS.map(({ w, whole }) => {
    const p = rootPattern(w);
    return whole
      ? `(?<![a-z0-9@$])${p}(?![a-z0-9])`
      : `(?<![a-z0-9@$])${p}${ENDINGS}`;
  }).join("|"),
  "gi",
);

/** Ordinary words a pattern would otherwise catch. */
const SAFE = /^shiitake/i;

/** The text with swear words starred out. */
export function cleanText(text: string): string {
  if (!text) return text;
  return text.replace(BAD, (m) => {
    if (SAFE.test(m)) return m;
    return m[0] + "*".repeat(Math.max(2, m.replace(/[._\-*]/g, "").length - 1));
  });
}

/* --------------------------------------------- the setting, live */

const EVENT = SETTINGS_EVENT;

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

function hiding() {
  try {
    const v = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
    return v["me.chat.profanity"] !== "off";
  } catch {
    return true;
  }
}

/** True while "Hide profanity" is on (the default). */
export function useHideProfanity(): boolean {
  return useSyncExternalStore(subscribe, hiding, () => true);
}

/** Text as this person should see it, following their setting. */
export function useClean(text: string): string {
  return useHideProfanity() ? cleanText(text) : text;
}
