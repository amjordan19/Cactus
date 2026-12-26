import { supabase } from "./backend";
import { reload } from "./club-server";

/**
 * The waiting room: until trading opens, people can make an account, start or
 * join a club and chat in it, and nothing else. The database decides who's
 * waiting and holds the lock (supabase/migrations/0021_waiting_room.sql);
 * this is the app's side of it.
 */

const SESSION = "cactus.session.v1";
const INVITE = "cactus.invite";
const START = "cactus.start";

/** Where you land after signing in: your club while you wait, else the app. */
export function homePath() {
  try {
    if ((JSON.parse(localStorage.getItem(SESSION) ?? "null") as { waiting?: boolean } | null)?.waiting) return "/waiting";
  } catch {}
  return "/individual";
}

/* An invite you opened before signing in, so you come back to it after. */
export function keepInvite(path: string) {
  try {
    sessionStorage.setItem(INVITE, path);
  } catch {}
}
export function takeInvite(): string | null {
  try {
    const path = sessionStorage.getItem(INVITE);
    sessionStorage.removeItem(INVITE);
    return path;
  } catch {
    return null;
  }
}

/** Remembers that you came in through /start, so "Create an account" goes back there. */
export function markStart() {
  try {
    sessionStorage.setItem(START, "1");
  } catch {}
}
export function cameFromStart() {
  try {
    return sessionStorage.getItem(START) !== null;
  } catch {
    return false;
  }
}

/* The photo picked at sign-up. It's saved once the account is open, which can
   be after an email is confirmed. Not a "cactus." key, so switching accounts
   doesn't put it away. */
const PHOTO = "cactusSignUpPhoto";
export function keepPhoto(email: string, photo: string) {
  try {
    localStorage.setItem(PHOTO, JSON.stringify({ email, photo }));
  } catch {}
}
export function takePhoto(email: string): string | null {
  try {
    const kept = JSON.parse(localStorage.getItem(PHOTO) ?? "null") as { email: string; photo: string } | null;
    if (kept?.email.toLowerCase() !== email.toLowerCase()) return null;
    localStorage.removeItem(PHOTO);
    return kept.photo;
  } catch {
    return null;
  }
}

type Face = { name: string; photo: string | null };
export type Invite = { slug: string; name: string; photo: string | null; about: string; member: boolean; count: number; members: Face[]; by: Face | null };

/** The club behind an invite link. "gone" when the code doesn't match one. */
export async function loadInvite(code: string, by?: string): Promise<Invite | "gone" | "offline"> {
  const { data, error } = await supabase().rpc("club_invite", { code, by_handle: by ?? null });
  if (error) return "offline";
  return (data as Invite | null) ?? "gone";
}

/** Runs a database function that changes a club; returns what went wrong in plain words, or null. */
async function change(fn: string, args: Record<string, unknown>): Promise<string | null> {
  const { error } = await supabase().rpc(fn, args);
  if (!error) await reload();
  if (!error) return null;
  return /failed to fetch|load failed/i.test(error.message) ? "Can't reach Cactus. Check your connection." : error.message;
}

export const joinFromInvite = (code: string) => change("join_waiting_club", { code });
export const setClubInfo = (club: string, info: { name: string; about: string; photo: string | null }) => change("set_club_info", { club, ...info });

/** The code in what someone pasted: a whole invite link, or just the code. */
export function codeFrom(text: string): { code: string; by?: string } | null {
  const link = /\/invite\/([a-z0-9]{6})(?:\/([a-z0-9_]{3,20}))?/i.exec(text);
  if (link) return { code: link[1].toUpperCase(), by: link[2]?.toLowerCase() };
  const code = text.trim().toUpperCase();
  return /^[A-Z0-9]{6}$/.test(code) ? { code } : null;
}
export const invitePath = (code: string, by?: string) => `/invite/${code}${by ? `/${by}` : ""}`;

/** A test copy of the app (a Vercel preview, or your own computer), not the real site. */
export const isTestCopy = () => /^cactus-(git-|[a-z0-9]+-amjordan19)/.test(location.hostname) || location.hostname === "localhost";
