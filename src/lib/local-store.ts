import { useSyncExternalStore } from "react";

/**
 * What you do in the app before accounts and a server exist: posts you send
 * to chats, your messages, proposals you make and your votes. Saved in this
 * browser only (localStorage), so other people don't see it yet. The shape is
 * close to what a server would store, so screens carry over later.
 */
export type ChatAdd = {
  id: string;
  convId: string;
  at: number;
  kind: "msg" | "post" | "proposal";
  text?: string;
  postId?: string;
  proposalId?: string;
};

export type StoredProposal = {
  id: string;
  club: string;
  action?: "Buy" | "Sell";
  symbol?: string;
  shares?: number;
  price?: number;
  /** Set for a proposed club settings change instead of a trade. */
  change?: { club: string; settingId: string; label: string; from: string; to: string; value: string; custom?: string };
  note: string;
  at: number;
  /** Other members' votes so far (sample: none yet). Your vote is in `votes`. */
  yes: number;
  no: number;
  needed: number;
};

/** A post you made on your feed, e.g. sharing a news story with a comment. */
export type MyPost = {
  id: string;
  at: number;
  text: string;
  newsId?: string;
  /** A copy of a shared story, so live news still shows after it rolls off. */
  news?: import("./sample-news").NewsItem;
  repostOf?: string;
};

/** A comment you left on a feed post (sample or your own). */
export type MyComment = { id: string; at: number; postId: string; text: string };

export type LocalData = {
  chat: ChatAdd[];
  proposals: StoredProposal[];
  votes: Record<string, "yes" | "no">;
  posts: MyPost[];
  comments: MyComment[];
  likes: Record<string, true>;
  /** Notifications opened up to this time. */
  seenAt?: number;
};

const KEY = "cactus.data.v1";
const EVENT = "cactus-data";
const empty: LocalData = { chat: [], proposals: [], votes: {}, posts: [], comments: [], likes: {} };

let cacheRaw: string | null | undefined;
let cache: LocalData = empty;

function read(): LocalData {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return cache;
  }
  if (raw !== cacheRaw) {
    cacheRaw = raw;
    try {
      cache = { ...empty, ...(raw ? JSON.parse(raw) : {}) };
    } catch {
      cache = empty;
    }
  }
  return cache;
}

function write(next: LocalData) {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage unavailable (private mode): changes last until reload.
    cacheRaw = undefined;
    cache = next;
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

/** Saved data, re-rendering when it changes (also across tabs). */
export function useLocalData(): LocalData {
  return useSyncExternalStore(subscribe, read, () => empty);
}

const newId = () => Math.random().toString(36).slice(2, 10);

export function addChat(add: Omit<ChatAdd, "id" | "at">) {
  const d = read();
  write({ ...d, chat: [...d.chat, { ...add, id: newId(), at: Date.now() }] });
}

/** Saves a proposal and posts it into the club's chat. Returns its id. */
export function addProposal(p: Omit<StoredProposal, "id" | "at">) {
  const d = read();
  const id = newId();
  const at = Date.now();
  write({
    ...d,
    proposals: [...d.proposals, { ...p, id, at }],
    chat: [...d.chat, { id: newId(), convId: p.club, at, kind: "proposal", proposalId: id }],
  });
  return id;
}

/** Posts to your feed (this device only for now). Returns its id. */
export function addPost(p: Omit<MyPost, "id" | "at">) {
  const d = read();
  const id = newId();
  write({ ...d, posts: [...d.posts, { ...p, id, at: Date.now() }] });
  return id;
}

export function toggleLike(postId: string) {
  const d = read();
  const likes = { ...d.likes };
  if (likes[postId]) delete likes[postId];
  else likes[postId] = true;
  write({ ...d, likes });
}

/** Reposts a post to your feed, or takes the repost back. */
export function toggleRepost(postId: string) {
  const d = read();
  const has = d.posts.some((p) => p.repostOf === postId);
  write({
    ...d,
    posts: has
      ? d.posts.filter((p) => p.repostOf !== postId)
      : [...d.posts, { id: newId(), at: Date.now(), text: "", repostOf: postId }],
  });
}

export function markNotificationsSeen() {
  const d = read();
  write({ ...d, seenAt: Date.now() });
}

export function addComment(postId: string, text: string) {
  const d = read();
  write({ ...d, comments: [...d.comments, { id: newId(), at: Date.now(), postId, text }] });
}

/** Records your confirmed vote on a proposal. */
export function castVote(proposalId: string, choice: "yes" | "no") {
  const d = read();
  write({ ...d, votes: { ...d.votes, [proposalId]: choice } });
}

export function timeLabel(at: number) {
  return new Date(at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}
