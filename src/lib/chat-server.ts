"use client";

import { useSyncExternalStore } from "react";
import { backendOn, supabase } from "./backend";
import { fetchProfile, profileByHandle, useSocial, type Profile } from "./social-server";

/**
 * Direct messages on the server: your one-on-one chats with real people,
 * both sides, updated live. A chat's address in the app stays the other
 * person's @handle (/messages/<handle>).
 */

export type MessageRow = {
  id: string;
  conversation_id: string;
  /** Null on a club's vote and trade lines when that member deleted their account. */
  sender: string | null;
  kind: "msg" | "post" | "proposal" | "trade";
  body: string;
  post_id: string | null;
  proposal_id: string | null;
  at: string;
};

/** A club's group chat on the server. */
export type ClubChat = { id: string; clubId: string; messages: MessageRow[] };

export type Dm = {
  id: string;
  /** The other person. */
  other: Profile;
  messages: MessageRow[];
};

type ChatState = { ready: boolean; me: string | null; dms: Dm[]; clubs: ClubChat[]; names: Record<string, string>; people: Record<string, Profile> };

const empty: ChatState = { ready: false, me: null, dms: [], clubs: [], names: {}, people: {} };
let state: ChatState = empty;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

let started = false;
let loading: Promise<void> | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;

function start() {
  if (started || !backendOn || typeof window === "undefined") return;
  started = true;
  const sb = supabase();
  sb.auth.onAuthStateChange((event, session) => {
    if (!session) {
      state = empty;
      emit();
      return;
    }
    if (event === "SIGNED_IN" || event === "INITIAL_SESSION") setTimeout(() => void reload(), 0);
  });
  sb.channel("chats")
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, later)
    .on("postgres_changes", { event: "*", schema: "public", table: "conversation_members" }, later)
    .on("postgres_changes", { event: "*", schema: "public", table: "chat_clears" }, later)
    .subscribe();
}

function later() {
  clearTimeout(timer);
  timer = setTimeout(() => void reload(), 250);
}

export function reload(): Promise<void> {
  if (loading) return loading.then(() => reload());
  loading = (async () => {
    const sb = supabase();
    const { data: auth } = await sb.auth.getSession();
    const me = auth.session?.user.id ?? null;
    if (!me) {
      state = empty;
      return;
    }
    // Row-level security only returns chats you're in (DMs and your clubs' chats).
    const { data: convs } = await sb.from("conversations").select("id, kind, club_id");
    const all = (convs ?? []) as { id: string; kind: "dm" | "club"; club_id: string | null }[];
    const ids = all.filter((c) => c.kind === "dm").map((c) => c.id);
    if (!all.length) {
      state = { ready: true, me, dms: [], clubs: [], names: {}, people: {} };
      return;
    }
    const [members, messages, clears] = await Promise.all([
      ids.length ? sb.from("conversation_members").select("conversation_id, user_id").in("conversation_id", ids) : Promise.resolve({ data: [] }),
      sb
        .from("messages")
        .select("id, conversation_id, sender, kind, body, post_id, proposal_id, at")
        .in(
          "conversation_id",
          all.map((c) => c.id),
        )
        .order("at")
        .limit(3000),
      // Chats you deleted: only what came after shows. (Missing before 0010 is applied: nothing hidden.)
      sb.from("chat_clears").select("conversation_id, at"),
    ]);
    const clearedAt = new Map(((clears.data ?? []) as { conversation_id: string; at: string }[]).map((c) => [c.conversation_id, c.at]));
    const others = new Map<string, string>();
    for (const m of (members.data ?? []) as { conversation_id: string; user_id: string }[]) if (m.user_id !== me) others.set(m.conversation_id, m.user_id);
    const msgs = ((messages.data ?? []) as MessageRow[]).filter((m) => {
      const cut = clearedAt.get(m.conversation_id);
      return !cut || Date.parse(m.at) > Date.parse(cut);
    });
    const { data: profs } = await sb
      .from("profiles")
      .select("id, handle, name, avatar")
      .in("id", [...new Set([...others.values(), ...msgs.flatMap((m) => (m.sender ? [m.sender] : []))])]);
    const byId = new Map(((profs ?? []) as Profile[]).map((p) => [p.id, p]));
    state = {
      ready: true,
      me,
      names: Object.fromEntries([...byId].map(([id, p]) => [id, p.name])),
      people: Object.fromEntries(byId),
      clubs: all
        .filter((c) => c.kind === "club" && c.club_id)
        .map((c) => ({ id: c.id, clubId: c.club_id!, messages: msgs.filter((m) => m.conversation_id === c.id) })),
      dms: ids.flatMap((id) => {
        const other = byId.get(others.get(id) ?? "");
        return other ? [{ id, other, messages: msgs.filter((m) => m.conversation_id === id) }] : [];
      }),
    };
  })().finally(() => {
    loading = null;
    emit();
  });
  return loading;
}

function subscribe(cb: () => void) {
  start();
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/** Your server DMs (empty with the server off or signed out). */
export function useChats(): ChatState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => empty,
  );
}

/** A club's chat, by the club's id. */
export const clubChatOf = (s: ChatState, clubId: string | undefined) => s.clubs.find((c) => c.clubId === clubId);

/** The chat with someone, by their @handle. */
export const dmWith = (s: ChatState, handle: string) => s.dms.find((d) => d.other.handle.toLowerCase() === handle.toLowerCase());

/** Whether a handle belongs to a real account (loads it if needed). */
export function useRealPerson(handle: string): Profile | undefined {
  const social = useSocial();
  const chats = useChats();
  return profileByHandle(social, handle) ?? chats.dms.find((d) => d.other.handle === handle)?.other;
}

/** Sends a message (or a shared post) to someone, opening the chat the first time. */
export async function sendDm(handle: string, msg: { text: string; postId?: string }): Promise<string | null> {
  const sb = supabase();
  start();
  if (!state.me) await reload();
  let conv = dmWith(state, handle)?.id;
  if (!conv) {
    const other = await fetchProfile(handle);
    if (!other) return "That person isn't on Cactus.";
    const { data, error } = await sb.rpc("start_dm", { other: other.id });
    if (error) return error.message;
    conv = data as string;
  }
  const { error } = await sb
    .from("messages")
    .insert({ conversation_id: conv, kind: msg.postId ? "post" : "msg", body: msg.text, post_id: msg.postId ?? null });
  await reload();
  // The database refuses messages when either of you blocked the other.
  return error ? (/row-level security/i.test(error.message) ? "You can't message this person." : error.message) : null;
}

/** Posts a message (or a shared Social post) in a club's chat. */
export async function sendClubMessage(slug: string, msg: { text: string; postId?: string }): Promise<string | null> {
  start();
  if (!state.me) await reload();
  const { money } = await import("./club-server");
  const clubId = money.clubId(slug);
  const conv = state.clubs.find((c) => c.clubId === clubId)?.id;
  if (!conv) return "This club's chat isn't available.";
  const shared = msg.postId && /^[0-9a-f]{8}-/.test(msg.postId) ? msg.postId : null;
  const { error } = await supabase()
    .from("messages")
    .insert({ conversation_id: conv, kind: shared ? "post" : "msg", body: msg.text || (shared ? "" : "Shared a post"), post_id: shared });
  await reload();
  return error?.message ?? null;
}

/**
 * Deletes a chat with someone from your inbox. Only yours: they keep their
 * copy, and if they write again it comes back with just the new messages.
 */
export async function deleteDm(handle: string): Promise<string | null> {
  start();
  if (!state.me) await reload();
  const conv = dmWith(state, handle)?.id;
  if (!conv) return null;
  // Gone from your inbox right away; the server confirms on reload.
  state = { ...state, dms: state.dms.map((d) => (d.id === conv ? { ...d, messages: [] } : d)) };
  emit();
  const { error } = await supabase().rpc("delete_chat", { conv });
  await reload();
  return error?.message ?? null;
}

/** Searches real people by name or @handle (not you). */
export async function searchPeople(q: string): Promise<Profile[]> {
  const term = q.trim().replace(/^@/, "").replace(/[%,()*]/g, "");
  if (!term) return [];
  const { data: auth } = await supabase().auth.getSession();
  const { data } = await supabase()
    .from("profiles")
    .select("id, handle, name, avatar")
    .or(`handle.ilike.%${term}%,name.ilike.%${term}%`)
    .neq("id", auth.session?.user.id ?? "")
    .limit(10);
  return (data ?? []) as Profile[];
}
