"use client";

import { useSyncExternalStore } from "react";
import { backendOn, supabase } from "./backend";

/**
 * Who is signed in.
 *
 * With the server on (the real app), Supabase Auth decides: the account,
 * password checks, email and two-factor all live there, and this keeps a
 * copy of your name, handle and photo on the device so screens can show
 * them right away. With the server off (the mockup), signing in just records
 * a name and email here; nothing is checked and no password is saved.
 */
export type Session = {
  name: string;
  email: string;
  /** Small square photo as a data URL (resized on this device). */
  photo?: string;
  twoFactor?: boolean;
  /** Account id and @handle (server accounts only). */
  id?: string;
  handle?: string;
  /** Private profile: others can't see your followers, following or clubs. */
  private?: boolean;
  /** In the waiting room: only clubs and club chat until trading opens. */
  waiting?: boolean;
  /** When trading opens, once there's a date. */
  opensAt?: string;
};

const KEY = "cactus.session.v1";
const listeners = new Set<() => void>();
let cache: { raw: string | null; value: Session | null } = { raw: null, value: null };

function read(): Session | null {
  if (backendOn) startBackend();
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {}
  if (raw !== cache.raw) {
    let value: Session | null = null;
    try {
      value = raw ? (JSON.parse(raw) as Session) : null;
    } catch {}
    cache = { raw, value };
  }
  return cache.value;
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

export function useSession() {
  return useSyncExternalStore(subscribe, read, () => null);
}

export function signedIn() {
  return read() !== null;
}

/** Saves who's signed in on this device (with the server on, only a copy of the server's account). */
export function signIn(s: Session) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {}
  listeners.forEach((l) => l());
}

/** Signs out here, and on the server when it's on. Wait for it before loading a new page, or the page load cuts it off. */
export async function signOut() {
  const done = backendOn ? Promise.all([supabase().auth.signOut(), fetch("/api/pass", { method: "DELETE", keepalive: true }).catch(() => {})]) : null;
  clearSession();
  await done;
}

function clearSession() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
  listeners.forEach((l) => l());
}

/**
 * Changes some fields of the signed-in session. With the server on, name,
 * photo and handle are saved to your profile there; the returned promise
 * says whether that worked.
 */
export async function updateSession(patch: Partial<Session>): Promise<string | null> {
  const s = read();
  if (!s) return null;
  if (backendOn && s.id) {
    const row: Record<string, string | boolean | null> = {};
    if ("name" in patch) row.name = patch.name ?? s.name;
    if ("photo" in patch) row.avatar = patch.photo ?? null;
    if ("handle" in patch && patch.handle) row.handle = patch.handle;
    if ("private" in patch) row.private = !!patch.private;
    if (Object.keys(row).length) {
      const { error } = await supabase().from("profiles").update(row).eq("id", s.id);
      if (error) return error.message;
    }
  }
  signIn({ ...s, ...patch });
  return null;
}

/* ------------------------------------------------------------------------ */
/* Server accounts                                                          */
/* ------------------------------------------------------------------------ */

let started = false;

/** Follows the server's sign-in state, keeping the device copy in step. */
function startBackend() {
  if (started || typeof window === "undefined") return;
  started = true;
  supabase().auth.onAuthStateChange((event, session) => {
    if (!session) {
      if (event === "SIGNED_OUT" || event === "INITIAL_SESSION") clearSession();
      return;
    }
    // Load the profile outside the auth callback (Supabase asks for this).
    setTimeout(() => void refreshProfile(), 0);
  });
}

/** Asks the server to open the full app on this device. "closed" while you're waiting or signed out. */
export async function getPass(): Promise<"open" | "closed" | "offline"> {
  const { data } = await supabase().auth.getSession();
  if (!data.session) return "closed";
  try {
    const res = await fetch("/api/pass", { method: "POST", headers: { Authorization: `Bearer ${data.session.access_token}` } });
    if (res.status >= 500) return "offline";
    return ((await res.json()) as { open?: boolean }).open ? "open" : "closed";
  } catch {
    return "offline";
  }
}

/** Reads your profile and two-factor state from the server into the device copy. */
export async function refreshProfile() {
  const sb = supabase();
  const { data: auth } = await sb.auth.getUser();
  const user = auth.user;
  if (!user) return clearSession();
  // With two-factor on, you're only signed in here once the code is checked.
  const { data: aal } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal && aal.nextLevel === "aal2" && aal.currentLevel !== "aal2") return clearSession();
  const { readProfiles } = await import("./social-server");
  const [profile, { data: factors }, room] = await Promise.all([
    readProfiles<{ handle: string; name: string; avatar: string | null; private?: boolean }>((cols) => sb.from("profiles").select(cols).eq("id", user.id).maybeSingle()),
    sb.auth.mfa.listFactors(),
    sb.rpc("waiting_room"),
  ]);
  const prev = read();
  const changedUser = prev?.id !== user.id;
  if (changedUser) switchDeviceData(user.id);
  signIn({
    id: user.id,
    email: user.email ?? "",
    name: profile?.name ?? user.user_metadata?.name ?? user.email?.split("@")[0] ?? "You",
    handle: profile?.handle ?? undefined,
    photo: profile?.avatar ?? undefined,
    private: profile?.private ?? false,
    // Can't ask (offline): keep what this device knew. Before 0021 is applied, nobody waits.
    ...(room.error && room.error.code !== "PGRST202" && !changedUser
      ? { waiting: prev?.waiting, opensAt: prev?.opensAt }
      : { waiting: !!room.data?.waiting, opensAt: room.data?.opens_at ?? undefined }),
    twoFactor: (factors?.totp ?? []).some((f) => f.status === "verified"),
  });
  // Waiting or not: if you were just put back in the waiting room, this takes the pass away.
  await getPass();
  // Server facts that the device data needs (e.g. the redeemed code).
  const { syncFromServer } = await import("./server-sync");
  await syncFromServer(user.id);
}

/* ------------------------------------------------------------------------ */
/* Keeping each account's device data apart                                 */
/* ------------------------------------------------------------------------ */

/** Device-level keys that never move between accounts. */
const DEVICE_KEYS = new Set(["cactus.auth", "cactus.session.v1", "cactus.owner", "cactus.fresh", "cactus.sync", "cactus.where", "cactus.settings.v1"]);
const isAccountKey = (k: string) => k.startsWith("cactus.") && !DEVICE_KEYS.has(k) && !k.startsWith("cactus.stash.");

/**
 * Until everything is on the server, trades, clubs and drafts are still kept
 * on the device. When a different account signs in here, the last account's
 * data is put aside (not deleted) and the new account's is brought back.
 * Data from before accounts existed goes to the first account to sign in.
 */
function switchDeviceData(uid: string) {
  try {
    const owner = localStorage.getItem("cactus.owner");
    if (owner === uid) return;
    if (owner) {
      const keep: Record<string, string> = {};
      for (const k of Object.keys(localStorage)) if (isAccountKey(k)) keep[k] = localStorage.getItem(k)!;
      localStorage.setItem(`cactus.stash.${owner}`, JSON.stringify(keep));
      for (const k of Object.keys(keep)) localStorage.removeItem(k);
      const back = localStorage.getItem(`cactus.stash.${uid}`);
      if (back) {
        for (const [k, v] of Object.entries(JSON.parse(back) as Record<string, string>)) localStorage.setItem(k, v);
        localStorage.removeItem(`cactus.stash.${uid}`);
      }
    }
    localStorage.setItem("cactus.owner", uid);
    window.dispatchEvent(new Event("cactus-data"));
  } catch {}
}
