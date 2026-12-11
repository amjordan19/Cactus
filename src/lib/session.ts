"use client";

import { useSyncExternalStore } from "react";

/**
 * Who is signed in, on this device only, until real accounts exist. Nothing
 * is checked and no password is ever saved: signing in just records a name
 * and email so the app can greet you.
 */
export type Session = {
  name: string;
  email: string;
  /** Small square photo as a data URL (resized on this device). */
  photo?: string;
  twoFactor?: boolean;
};

const KEY = "cactus.session.v1";
const listeners = new Set<() => void>();
let cache: { raw: string | null; value: Session | null } = { raw: null, value: null };

function read(): Session | null {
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

export function signIn(s: Session) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {}
  listeners.forEach((l) => l());
}

export function signOut() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
  listeners.forEach((l) => l());
}

/** Changes some fields of the signed-in session. */
export function updateSession(patch: Partial<Session>) {
  const s = read();
  if (s) signIn({ ...s, ...patch });
}
