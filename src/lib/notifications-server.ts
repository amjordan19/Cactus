"use client";

import { useSyncExternalStore } from "react";
import { backendOn, supabase } from "./backend";
import { STORAGE_KEY } from "./settings-schema";
import { readSaved, SETTINGS_EVENT } from "./settings-store";

/**
 * Your notifications, from the server (made there when something happens:
 * see supabase/migrations/0007_settings_work.sql). Each kind follows one of
 * your Notifications settings; switched-off kinds aren't shown or counted.
 */

export type ServerNotice = {
  id: string;
  kind: "vote" | "result" | "order" | "money" | "chat";
  text: string;
  href: string;
  at: number;
  read: boolean;
};

type Row = { id: string; kind: ServerNotice["kind"]; data: { text?: string; href?: string }; at: string; read_at: string | null };

/** The setting that controls each kind. */
const settingOf: Record<ServerNotice["kind"], string> = {
  vote: "me.notify.votes",
  result: "me.notify.votes",
  order: "me.notify.account",
  money: "me.notify.account",
  chat: "me.notify.chat",
};

type State = { ready: boolean; items: ServerNotice[] };
const empty: State = { ready: false, items: [] };
let state: State = empty;
let shown: ServerNotice[] = [];
const listeners = new Set<() => void>();

function filter() {
  const v = readSaved(STORAGE_KEY);
  shown = state.items.filter((n) => v[settingOf[n.kind]] !== "off");
  listeners.forEach((l) => l());
}

let started = false;
let timer: ReturnType<typeof setTimeout> | undefined;

function start() {
  if (started || !backendOn || typeof window === "undefined") return;
  started = true;
  const sb = supabase();
  sb.auth.onAuthStateChange((event, session) => {
    if (!session) {
      state = empty;
      filter();
      return;
    }
    if (event === "SIGNED_IN" || event === "INITIAL_SESSION") setTimeout(() => void reload(), 0);
  });
  sb.channel("notifications")
    .on("postgres_changes", { event: "*", schema: "public", table: "notifications" }, () => {
      clearTimeout(timer);
      timer = setTimeout(() => void reload(), 250);
    })
    .subscribe();
  window.addEventListener(SETTINGS_EVENT, filter);
  window.addEventListener("storage", filter);
}

async function reload() {
  const sb = supabase();
  const { data: auth } = await sb.auth.getSession();
  if (!auth.session) {
    state = empty;
    return filter();
  }
  const { data } = await sb.from("notifications").select("id, kind, data, at, read_at").order("at", { ascending: false }).limit(100);
  state = {
    ready: true,
    items: ((data ?? []) as Row[])
      .filter((r) => r.kind in settingOf)
      .map((r) => ({ id: r.id, kind: r.kind, text: r.data?.text ?? "", href: r.data?.href ?? "/", at: Date.parse(r.at), read: !!r.read_at })),
  };
  filter();
}

function subscribe(cb: () => void) {
  start();
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/** Your notifications, newest first, without the kinds you've switched off. Empty with the server off. */
const none: ServerNotice[] = [];

export function useNotifications(): ServerNotice[] {
  return useSyncExternalStore(
    subscribe,
    () => shown,
    () => none,
  );
}

/** True once notifications have loaded from the server. */
export function useNotificationsReady(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => state.ready,
    () => false,
  );
}

/** Marks everything read (opening Notifications). */
export async function readAll() {
  if (!state.items.some((n) => !n.read)) return;
  await supabase().rpc("read_notifications");
  await reload();
}

/** Marks a chat's notification read when you open that chat. */
export async function readChat(href: string) {
  if (!backendOn || (state.ready && !state.items.some((n) => n.kind === "chat" && !n.read && n.href === href))) return;
  await supabase().rpc("read_chat_notifications", { link: href });
  await reload();
}
