"use client";

import { useSyncExternalStore } from "react";
import { backendOn, supabase } from "./backend";
import { resetApp } from "./reset";
import { reload as reloadSocial } from "./social-server";

/**
 * Reporting, blocking, moderating and deleting your account. The rules are
 * enforced by the database (supabase/migrations/0019_safety.sql); this only
 * asks for them and keeps your list of blocked people.
 */

export type BlockedPerson = { id: string; name: string; handle: string };
export type ReportKind = "post" | "comment" | "message" | "person" | "club";

type SafetyState = { blocked: BlockedPerson[]; moderator: boolean };
const empty: SafetyState = { blocked: [], moderator: false };
let state: SafetyState = empty;
const listeners = new Set<() => void>();
const set = (next: SafetyState) => {
  state = next;
  listeners.forEach((l) => l());
};

let started = false;
function start() {
  if (started || !backendOn || typeof window === "undefined") return;
  started = true;
  supabase().auth.onAuthStateChange((event, session) => {
    if (!session) return set(empty);
    if (event === "SIGNED_IN" || event === "INITIAL_SESSION") setTimeout(() => void load(), 0);
  });
}

async function load() {
  const sb = supabase();
  const [{ data: rows }, { data: moderator }] = await Promise.all([sb.from("blocks").select("blocked").order("at", { ascending: false }), sb.rpc("is_moderator")]);
  const ids = ((rows ?? []) as { blocked: string }[]).map((r) => r.blocked);
  const { data: people } = ids.length ? await sb.from("profiles").select("id, name, handle").in("id", ids) : { data: [] };
  const byId = new Map(((people ?? []) as BlockedPerson[]).map((p) => [p.id, p]));
  set({ blocked: ids.flatMap((id) => byId.get(id) ?? []), moderator: moderator === true });
}

/** People you've blocked, and whether you're a moderator. */
export function useSafety(): SafetyState {
  return useSyncExternalStore(
    (cb) => {
      start();
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
    () => empty,
  );
}

/** Runs a database function; returns what went wrong in plain words, or null. */
async function call(fn: string, args: Record<string, unknown>): Promise<string | null> {
  const { error } = await supabase().rpc(fn, args);
  if (!error) return null;
  if (/failed to fetch/i.test(error.message)) return "Can't reach Cactus. Check your connection.";
  return error.message;
}

export async function setBlock(person: string, blocked: boolean) {
  const error = await call("set_block", { person, blocked });
  if (!error) await Promise.all([load(), reloadSocial()]);
  return error;
}

/** Reports something. A club is reported by its code, everything else by its id. */
export const report = (kind: ReportKind, target: string, reason: string) =>
  kind === "club" ? call("report_club", { code: target, reason }) : call("report", { kind, target, reason });

export type Report = {
  id: string;
  kind: ReportKind;
  target: string;
  reason: string;
  copy: string;
  at: string;
  by: string | null;
  person: BlockedPerson | null;
  /** The post to open, for a post or comment that's still up. */
  post: string | null;
};

export async function loadReports(): Promise<{ reports: Report[]; banned: BlockedPerson[] } | null> {
  const { data, error } = await supabase().rpc("mod_reports");
  return error ? null : (data as { reports: Report[]; banned: BlockedPerson[] });
}

export const mod = {
  dismiss: (id: string) => call("mod_dismiss", { report: id }),
  remove: async (kind: ReportKind, target: string) => {
    const error = await call("mod_remove", { kind, target });
    if (!error) await reloadSocial();
    return error;
  },
  ban: async (person: string, banned: boolean) => {
    const error = await call("mod_ban", { person, banned });
    if (!error) await reloadSocial();
    return error;
  },
};

<<<<<<< HEAD
export type SignUpRow = { id: string; email: string; at: string; invited_by: string | null; brought: number };

/** Everyone who signed up for the test on the website, newest first. */
export async function loadSignUps(): Promise<SignUpRow[] | null> {
  const { data, error } = await supabase().rpc("mod_signups");
  return error ? null : (data as SignUpRow[]);
}

export const removeSignUp = (id: string) => call("mod_remove_signup", { signup: id });

=======
>>>>>>> origin/main
/** Deletes your account for good, then clears this device. Returns what went wrong, if anything. */
export async function deleteAccount(password: string): Promise<string | null> {
  const error = await call("delete_account", { password });
  if (!error) resetApp();
  return error;
}
