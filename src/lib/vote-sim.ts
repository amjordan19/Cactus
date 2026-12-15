import { useSyncExternalStore } from "react";

/**
 * Until real members can vote, the other members of a club vote on your
 * proposals by themselves: one every few seconds after you post it, mostly
 * yes. It's the same every time for a given proposal, so the result is
 * stable across screens and reloads.
 */
const STEP_MS = 4000;

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Other members' votes on a proposal of yours, as of `now`. */
export function othersVotes(
  p: { id: string; at?: number; yes: number; no: number; needed: number },
  members: number,
  now: number,
  mine?: "yes" | "no" | "skip" | null,
) {
  if (!p.at) return { yes: p.yes, no: p.no };
  // Your own vote counts toward the result, so others stop once it's decided.
  const myYes = mine === "yes" ? 1 : 0;
  const myNo = mine === "no" ? 1 : 0;
  const others = Math.max(0, members - 1);
  const cast = Math.min(others, Math.max(0, Math.floor((now - p.at) / STEP_MS)));
  let yes = p.yes;
  let no = p.no;
  for (let i = 0; i < cast; i++) {
    if (yes + myYes >= p.needed || no + myNo > members - p.needed) break;
    if (hash(`${p.id}:${i}`) % 5 === 0) no++;
    else yes++;
  }
  return { yes, no };
}

/** True while other members still have votes to cast on this proposal. */
export function stillVoting(p: { id: string; at?: number; yes: number; no: number; needed: number }, members: number, now: number) {
  if (!p.at) return false;
  const v = othersVotes(p, members, now);
  const done = v.yes >= p.needed || v.no > members - p.needed;
  return !done && now - p.at < STEP_MS * members;
}

// A shared clock for vote progress. 0 on the server, so nothing is read at render.
let clock = 0;
const clockListeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;

function subscribeClock(cb: () => void) {
  clockListeners.add(cb);
  if (!timer)
    timer = setInterval(() => {
      clock = Date.now();
      clockListeners.forEach((l) => l());
    }, 1500);
  return () => {
    clockListeners.delete(cb);
    if (!clockListeners.size && timer) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}

function readClock() {
  if (!clock) clock = Date.now();
  return clock;
}

/** The current time on the device, updated every 1.5 seconds; 0 on the server. */
export function useNow() {
  return useSyncExternalStore(subscribeClock, readClock, () => 0);
}
