"use client";

import { useSyncExternalStore } from "react";
import { backendOn, supabase } from "./backend";
import type { NewsItem } from "./sample-news";
import type { FeedPost, SampleReply, Sentiment } from "./sample-feed";

/**
 * Social on the server: everyone's posts, comments, likes and follows,
 * shared between people and updated live. Screens keep using the same
 * shapes as before: your own things show up in useLocalData() (posts,
 * comments, likes, follows), and other people's posts come from here as
 * FeedPosts next to the sample ones.
 */

/** `private`: their followers, following and clubs are hidden from others. */
export type Profile = { id: string; handle: string; name: string; avatar: string | null; private?: boolean };

/**
 * Profile columns to read. `private` arrives with 0013_private_profiles.sql;
 * until that's applied on the server, reads leave it out instead of failing.
 */
let withPrivate = true;
type ProfileQuery = PromiseLike<{ data: unknown; error: { code?: string } | null }>;
export async function readProfiles<T>(run: (cols: string) => ProfileQuery): Promise<T | null> {
  const r = await run(withPrivate ? "id, handle, name, avatar, private" : "id, handle, name, avatar");
  if (r.error?.code === "42703" && withPrivate) {
    withPrivate = false;
    return readProfiles(run);
  }
  return (r.data as T) ?? null;
}

type PostRow = {
  id: string;
  author: string;
  body: string;
  sentiment: Sentiment | null;
  stock: string | null;
  news: NewsItem | null;
  repost_of: string | null;
  created_at: string;
};
type CommentRow = { id: string; post_id: string; author: string; reply_to: string | null; body: string; created_at: string };
type LikeRow = { post_id: string; user_id: string };
type FollowRow = { follower: string; followee: string };

export type SocialState = {
  ready: boolean;
  me: string | null;
  posts: PostRow[];
  comments: CommentRow[];
  likes: LikeRow[];
  follows: FollowRow[];
  tickerFollows: string[];
  profiles: Record<string, Profile>;
};

const empty: SocialState = { ready: false, me: null, posts: [], comments: [], likes: [], follows: [], tickerFollows: [], profiles: {} };
let state: SocialState = empty;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

/** Server ids are UUIDs; sample posts and comments have short ids and stay on the device. */
export const isServerId = (id: string | undefined) => !!id && /^[0-9a-f]{8}-[0-9a-f]{4}-/.test(id);

/** The signed-in account's id, from the device copy of the session. */
function signedInId(): string | null {
  try {
    return (JSON.parse(localStorage.getItem("cactus.session.v1") ?? "null") as { id?: string } | null)?.id ?? null;
  } catch {
    return null;
  }
}

/** A comment saved on the server (its likes stay on the device for now). */
export const isServerComment = (id: string) => state.comments.some((c) => c.id === id);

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
    if (event === "SIGNED_IN" || event === "INITIAL_SESSION" || event === "USER_UPDATED") setTimeout(() => void reload(), 0);
  });
  // Anything anyone changes on Social reloads it here (a moment later, batched).
  sb.channel("social")
    .on("postgres_changes", { event: "*", schema: "public", table: "posts" }, later)
    .on("postgres_changes", { event: "*", schema: "public", table: "comments" }, later)
    .on("postgres_changes", { event: "*", schema: "public", table: "likes" }, later)
    .subscribe();
}

function later() {
  clearTimeout(timer);
  timer = setTimeout(() => void reload(), 400);
}

/** Loads the latest posts and everything around them. */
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
    const [posts, follows, tickers] = await Promise.all([
      sb.from("posts").select("id, author, body, sentiment, stock, news, repost_of, created_at").order("created_at", { ascending: false }).limit(300),
      sb.from("follows").select("follower, followee"),
      sb.from("ticker_follows").select("symbol").eq("user_id", me),
    ]);
    const postRows = (posts.data ?? []) as PostRow[];
    const ids = postRows.map((p) => p.id);
    const [comments, likes] = ids.length
      ? await Promise.all([
          sb.from("comments").select("id, post_id, author, reply_to, body, created_at").in("post_id", ids).order("created_at"),
          sb.from("likes").select("post_id, user_id").in("post_id", ids),
        ])
      : [{ data: [] }, { data: [] }];
    const followRows = (follows.data ?? []) as FollowRow[];
    const people = new Set<string>([me, ...postRows.map((p) => p.author), ...((comments.data ?? []) as CommentRow[]).map((c) => c.author)]);
    for (const f of followRows) people.add(f.follower).add(f.followee);
    const profs = await readProfiles<Profile[]>((cols) => sb.from("profiles").select(cols).in("id", [...people]));
    state = {
      ready: true,
      me,
      posts: postRows,
      comments: (comments.data ?? []) as CommentRow[],
      likes: (likes.data ?? []) as LikeRow[],
      follows: followRows,
      tickerFollows: ((tickers.data ?? []) as { symbol: string }[]).map((t) => t.symbol),
      profiles: Object.fromEntries(((profs ?? []) as Profile[]).map((p) => [p.id, p])),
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

const get = () => state;
const getServer = () => empty;

/** Everything on Social from the server (empty with the server off or signed out). */
export function useSocial(): SocialState {
  return useSyncExternalStore(subscribe, get, getServer);
}

/* ------------------------------------------------------------------------ */
/* Shapes the screens already use                                           */
/* ------------------------------------------------------------------------ */

export function ago(at: number) {
  const m = Math.round((Date.now() - at) / 60000);
  if (m < 1) return "now";
  if (m < 60) return `${m}m`;
  const h = Math.round(m / 60);
  return h < 24 ? `${h}h` : new Date(at).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** Your own server posts, comments, likes and follows, in the device data's shapes. */
export function mineOf(s: SocialState) {
  if (!s.me) return null;
  const me = s.me;
  return {
    posts: s.posts
      .filter((p) => p.author === me)
      .map((p) => ({
        id: p.id,
        at: Date.parse(p.created_at),
        text: p.body,
        news: p.news ?? undefined,
        newsId: p.news?.id,
        repostOf: p.repost_of ?? undefined,
        stock: p.stock ?? undefined,
        sentiment: p.sentiment ?? undefined,
      }))
      .reverse(),
    comments: s.comments
      .filter((c) => c.author === me)
      .map((c) => ({ id: c.id, at: Date.parse(c.created_at), postId: c.post_id, text: c.body, ...(c.reply_to ? { replyTo: c.reply_to } : {}) })),
    likes: Object.fromEntries(s.likes.filter((l) => l.user_id === me).map((l) => [l.post_id, true as const])),
    follows: s.follows.filter((f) => f.follower === me).flatMap((f) => (s.profiles[f.followee] ? [s.profiles[f.followee].handle] : [])),
    tickerFollows: s.tickerFollows,
  };
}

/** A comment tree from the server, as sample-style replies (ids kept so you can answer them). */
function repliesOf(s: SocialState, postId: string, parent: string | null): SampleReply[] {
  return s.comments
    .filter((c) => c.post_id === postId && c.reply_to === parent)
    .map((c) => {
      const p = s.profiles[c.author];
      const mine = c.author === s.me;
      return {
        id: c.id,
        author: mine ? "You" : (p?.name ?? "Someone"),
        handle: mine ? "you" : p?.handle,
        photo: mine ? undefined : (p?.avatar ?? undefined),
        text: c.body,
        time: ago(Date.parse(c.created_at)),
        likes: 0,
        replies: repliesOf(s, postId, c.id),
      };
    });
}

/** Other people's posts (and their reposts) as feed posts, newest first, with live counts. */
export function othersPosts(s: SocialState): { post: FeedPost; at: number; repostedBy?: string; repostedByHandle?: string }[] {
  if (!s.me) return [];
  const byId = new Map(s.posts.map((p) => [p.id, p]));
  return s.posts
    .filter((p) => p.author !== s.me)
    .flatMap((p) => {
      const orig = p.repost_of ? byId.get(p.repost_of) : p;
      if (!orig) return [];
      const who = s.profiles[p.author];
      return [
        {
          post: feedPostOf(s, orig),
          at: Date.parse(p.created_at),
          ...(p.repost_of ? { repostedBy: who?.name ?? "Someone", repostedByHandle: who?.handle } : {}),
        },
      ];
    });
}

/** One server post in the feed's shape. Counts leave out your own like and repost (screens add those). */
export function feedPostOf(s: SocialState, p: PostRow): FeedPost {
  const author = s.profiles[p.author];
  const mine = p.author === s.me;
  return {
    id: p.id,
    author: mine ? "You" : (author?.name ?? "Someone"),
    handle: mine ? "you" : (author?.handle ?? ""),
    photo: mine ? undefined : (author?.avatar ?? undefined),
    time: ago(Date.parse(p.created_at)),
    text: p.body,
    news: p.news ?? undefined,
    newsId: p.news?.id,
    stock: p.stock ?? undefined,
    sentiment: p.sentiment ?? undefined,
    likes: s.likes.filter((l) => l.post_id === p.id && l.user_id !== s.me).length,
    reposts: s.posts.filter((x) => x.repost_of === p.id && x.author !== s.me).length,
    comments: s.comments.filter((c) => c.post_id === p.id).length,
    // Mine are added by the screens from your own comments; others' come with the post.
    replies: repliesOf({ ...s, comments: s.comments }, p.id, null).filter((r) => r.handle !== "you"),
    server: true,
  };
}

/** A post from the server by id, in the feed's shape. */
export function serverPost(s: SocialState, id: string): FeedPost | null {
  const p = s.posts.find((x) => x.id === id && !x.repost_of);
  return p ? feedPostOf(s, p) : null;
}

/** Every comment on a server post, mine included, as a tree. */
export function serverThread(s: SocialState, postId: string): SampleReply[] {
  return repliesOf(s, postId, null);
}

/** Someone with a real account, by @handle. */
export function profileByHandle(s: SocialState, handle: string): Profile | undefined {
  return Object.values(s.profiles).find((p) => p.handle.toLowerCase() === handle.toLowerCase());
}

/** Looks up a person who isn't in the loaded feed (e.g. opened from a link). */
export async function fetchProfile(handle: string): Promise<Profile | null> {
  const data = await readProfiles<Profile>((cols) => supabase().from("profiles").select(cols).eq("handle", handle).maybeSingle());
  if (data) {
    state = { ...state, profiles: { ...state.profiles, [data.id]: data } };
    emit();
  }
  return data;
}

/** Followers and following counts for a person. */
export function followCounts(s: SocialState, id: string) {
  return { followers: s.follows.filter((f) => f.followee === id).length, following: s.follows.filter((f) => f.follower === id).length };
}

/* ------------------------------------------------------------------------ */
/* Changes                                                                  */
/* ------------------------------------------------------------------------ */

/** Makes sure the signed-in state is loaded before a change. */
async function ready() {
  start();
  if (!state.me) await reload();
  return state.me;
}

async function run(make: () => PromiseLike<{ error: { message: string } | null }>) {
  if (!(await ready())) return { message: "not signed in" };
  const { error } = await make();
  if (error) console.error("Cactus:", error.message);
  await reload();
  return error;
}

export const server = {
  addPost: (p: { text: string; stock?: string; sentiment?: Sentiment; news?: NewsItem }) =>
    run(() => supabase().from("posts").insert({ body: p.text, stock: p.stock ?? null, sentiment: p.sentiment ?? null, news: p.news ?? null })),
  /** Deletes your post for everyone, with its comments, likes and reposts. */
  deletePost: (postId: string) => {
    state = { ...state, posts: state.posts.filter((p) => p.id !== postId && p.repost_of !== postId), comments: state.comments.filter((c) => c.post_id !== postId) };
    emit();
    return run(() => supabase().from("posts").delete().eq("id", postId).eq("author", state.me!));
  },
  /** Deletes your comment, and the replies under it. */
  deleteComment: (commentId: string) => {
    const gone = new Set([commentId]);
    for (let grew = true; grew; ) {
      grew = false;
      for (const c of state.comments)
        if (c.reply_to && gone.has(c.reply_to) && !gone.has(c.id)) {
          gone.add(c.id);
          grew = true;
        }
    }
    state = { ...state, comments: state.comments.filter((c) => !gone.has(c.id)) };
    emit();
    return run(() => supabase().from("comments").delete().eq("id", commentId).eq("author", state.me!));
  },
  toggleRepost: (postId: string) =>
    run(() => {
      const mine = state.posts.find((p) => p.author === state.me && p.repost_of === postId);
      return mine ? supabase().from("posts").delete().eq("id", mine.id) : supabase().from("posts").insert({ body: "", repost_of: postId });
    }),
  toggleLike: (postId: string) =>
    run(() => {
      const liked = state.likes.some((l) => l.post_id === postId && l.user_id === state.me);
      return liked ? supabase().from("likes").delete().eq("post_id", postId).eq("user_id", state.me!) : supabase().from("likes").insert({ post_id: postId });
    }),
  addComment: (postId: string, text: string, replyTo?: string) =>
    run(() => supabase().from("comments").insert({ post_id: postId, body: text, reply_to: isServerId(replyTo) ? replyTo : null })),
  toggleFollow: async (handle: string) => {
    await ready();
    const p = profileByHandle(state, handle) ?? (await fetchProfile(handle));
    if (!p || !state.me) return;
    const on = state.follows.some((f) => f.follower === state.me && f.followee === p.id);
    return run(() => on ? supabase().from("follows").delete().eq("follower", state.me).eq("followee", p.id) : supabase().from("follows").insert({ followee: p.id }));
  },
  toggleTickerFollow: (symbol: string) =>
    run(() => {
      const on = state.tickerFollows.includes(symbol);
      return on ? supabase().from("ticker_follows").delete().eq("user_id", state.me!).eq("symbol", symbol) : supabase().from("ticker_follows").insert({ symbol });
    }),
  /** Whether server Social is in use right now (server on and signed in). */
  live: () => backendOn && signedInId() !== null,
};

/** True once the page is running for a signed-in real account (false while it first renders). */
export function useLiveAccount() {
  return useSyncExternalStore(
    () => () => {},
    () => server.live(),
    () => false,
  );
}
