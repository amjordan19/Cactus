import { useSyncExternalStore } from "react";
import { useMemo } from "react";
import { backendOn, supabase } from "./backend";
import { isServerComment, isServerId, mineOf, server, useSocial } from "./social-server";
import { money, moneyOf, moneyState, useMoney } from "./club-server";
import { findPerson } from "./people";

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
  /** Who proposed it (server clubs; "You" for yours). */
  proposer?: string;
  /** A request to join the club (server clubs): who and how much they put in. */
  join?: { name: string; amount: number };
  /** A vote to remove a member (server clubs); `me` when it's you. */
  remove?: { name: string; me: boolean };
  /** Real votes from the server; when set, nobody votes by themselves. */
  real?: import("./club-server").RealCount;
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
  /** A stock card attached to the post. */
  stock?: string;
  /** Your take on the stock: bullish, bearish or neutral. */
  sentiment?: import("./sample-feed").Sentiment;
};

/** A comment you left on a feed post (sample or your own). */
export type MyComment = {
  id: string;
  at: number;
  postId: string;
  text: string;
  /** The comment this answers, when it's a reply to a comment rather than to the post. */
  replyTo?: string;
};

/**
 * A trade in your own account, filled right away at the last price. With
 * `from`, the shares weren't bought: they came with you from that club.
 */
export type MyTrade = { id: string; at: number; symbol: string; name: string; shares: number; price: number; from?: string };

/** A club you started or joined on this device. Base trades come with a joined club. */
export type MyClub = {
  slug: string;
  name: string;
  members: string[];
  start: number;
  at: number;
  code: string;
  /** `movedTo`: shares a leaving member took with them, not a sale. */
  trades?: { symbol: string; shares: number; price: number; at: number; movedTo?: string }[];
  joinedFrom?: string;
  /** What you put in from your own buying power: when you made or joined it, plus `adds`. */
  paidIn?: number;
  /** Money you added later, and what the club was worth just before. */
  adds?: { amount: number; t: number; worth: number }[];
  /** Your fraction of the club, when it isn't paidIn over starting cash (joining an older club). */
  share?: number;
  /** Cash added to the club after it started (e.g. your money when you joined). */
  deposits?: { amount: number; t: number }[];
  /** A club on the server: its id, each member's real stake and its cash. */
  server?: { id: string; stakes: Record<string, number>; cash: number };
};

/** A request to join a club: your money is held until members approve or turn it down. */
export type JoinRequest = {
  id: string;
  slug: string;
  amount: number;
  at: number;
  status?: "declined";
  /** A request on the server: the club's name and where the vote stands. */
  server?: { name: string; state: "pending" | "declined" };
};

/** What you got back when you left a club (stocks at that price, plus cash), and what you had put in. */
export type ClubPayout = { slug: string; name: string; paidIn: number; /** Money added after joining (not in paidIn). */ adds?: { amount: number; t: number }[]; joinedAt: number; amount: number; at: number };

/** Money you took out of a club while staying in it (stocks at that price, plus cash). */
export type ClubWithdrawal = { slug: string; name: string; amount: number; at: number };

export type LocalData = {
  chat: ChatAdd[];
  proposals: StoredProposal[];
  votes: Record<string, "yes" | "no" | "skip">;
  posts: MyPost[];
  comments: MyComment[];
  likes: Record<string, true>;
  /** Notifications opened up to this time. */
  seenAt?: number;
  /** Your own trades (buys positive shares, sells negative). */
  trades: MyTrade[];
  /** Your watchlist once you've changed it; until then the sample list. */
  watchlist?: { symbol: string; name: string }[];
  /** Clubs you started or joined here, and sample clubs you left. */
  myClubs: MyClub[];
  left: string[];
  /** People you invited, by club. */
  invites: Record<string, string[]>;
  /** When each of your passed trade proposals was carried out. */
  executed: Record<string, number>;
  /** Your proposals you canceled, and when. */
  canceled?: Record<string, number>;
  /** When you redeemed your paper-money code (once per account). */
  redeemedAt?: number;
  /** People you follow on Social, once you've changed it. */
  follows?: string[];
  /** Tickers you follow on Social: their posts show in Following. */
  tickerFollows?: string[];
  /** Clubs you left, with what came back to your buying power. */
  payouts?: ClubPayout[];
  withdrawals?: ClubWithdrawal[];
  /** Your requests to join clubs. */
  joinRequests?: JoinRequest[];
  /** Turned-down server join requests you dismissed. */
  dismissed?: string[];
};

const KEY = "cactus.data.v1";
const EVENT = "cactus-data";
const empty: LocalData = {
  chat: [],
  proposals: [],
  votes: {},
  posts: [],
  comments: [],
  likes: {},
  trades: [],
  myClubs: [],
  left: [],
  invites: {},
  executed: {},
};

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

/**
 * Saved data, re-rendering when it changes (also across tabs). With the
 * server on, your Social posts, comments, likes and follows come from the
 * server and are merged in here, so screens read them the same way.
 */
export function useLocalData(): LocalData {
  const local = useSyncExternalStore(subscribe, read, () => empty);
  const social = useSocial();
  const cash = useMoney();
  return useMemo(() => {
    const mine = mineOf(social);
    // Signed in to the server: money, clubs and votes come only from there
    // (nothing until it has loaded, so device data never flashes up).
    const m = moneyOf(cash) ?? (backendOn && money.live() ? moneyOf({ ...cash, me: "loading" }) : null);
    if (!mine && !m) return local;
    return {
      ...local,
      ...(m
        ? {
            trades: m.trades,
            myClubs: m.myClubs,
            payouts: m.payouts,
            withdrawals: m.withdrawals,
            joinRequests: m.joinRequests.filter((r) => !(local.dismissed ?? []).includes(r.id)),
            proposals: m.proposals,
            votes: { ...local.votes, ...m.votes },
            canceled: m.canceled,
            left: [],
          }
        : {}),
      ...(mine
        ? {
            posts: [...local.posts, ...mine.posts].sort((a, b) => a.at - b.at),
            comments: [...local.comments, ...mine.comments],
            likes: { ...local.likes, ...mine.likes },
            // Sample people can only be followed on the device; real people on the server.
            follows: [...new Set([...(local.follows ?? []), ...mine.follows])],
            tickerFollows: mine.tickerFollows,
          }
        : {}),
    };
  }, [local, social, cash]);
}

/** Shows a refused server request on screen (see ServerNotice). */
async function report(p: Promise<{ error?: string }>) {
  const { error } = await p;
  if (error) window.dispatchEvent(new CustomEvent("cactus-error", { detail: error }));
}

/** Your server join requests as they stand. */
const moneyRequests = () => moneyOf(moneyState())?.joinRequests ?? [];

/** Posts to a server club's chat. */
async function clubChat(slug: string, text: string, postId?: string) {
  const { sendClubMessage } = await import("./chat-server");
  const error = await sendClubMessage(slug, { text, postId });
  return error ? { error } : {};
}

/** Server posts are liked, reposted and commented on the server; sample ones on the device. */
const onServer = (postId: string) => server.live() && isServerId(postId);

const newId = () => Math.random().toString(36).slice(2, 10);

export function addChat(add: Omit<ChatAdd, "id" | "at">) {
  if (money.live() && money.isServerClub(add.convId)) return void report(clubChat(add.convId, add.text ?? "", add.postId));
  const d = read();
  write({ ...d, chat: [...d.chat, { ...add, id: newId(), at: Date.now() }] });
}

/** Saves a proposal and posts it into the club's chat. Returns its id. */
export function addProposal(p: Omit<StoredProposal, "id" | "at">) {
  if (money.live()) {
    void report(money.propose({ ...p, id: "", at: 0 }));
    return "";
  }
  const d = read();
  const id = newId();
  const at = Date.now();
  write({
    ...d,
    proposals: [...d.proposals, { ...p, id, at }],
    chat: [...d.chat, { id: newId(), convId: p.club, at, kind: "proposal", proposalId: id }],
    // Proposing counts as your yes vote; you can still change it.
    votes: { ...d.votes, [id]: "yes" },
  });
  return id;
}

/** Posts to your feed (this device only for now). Returns its id. */
export function addPost(p: Omit<MyPost, "id" | "at">) {
  if (server.live()) {
    void server.addPost({ text: p.text, stock: p.stock, sentiment: p.sentiment, news: p.news });
    return "";
  }
  const d = read();
  const id = newId();
  write({ ...d, posts: [...d.posts, { ...p, id, at: Date.now() }] });
  return id;
}

export function toggleLike(postId: string) {
  // Comment likes stay on the device for now.
  if (onServer(postId) && !isServerComment(postId)) return void server.toggleLike(postId);
  const d = read();
  const likes = { ...d.likes };
  if (likes[postId]) delete likes[postId];
  else likes[postId] = true;
  write({ ...d, likes });
}

/** Reposts a post to your feed, or takes the repost back. */
export function toggleRepost(postId: string) {
  if (onServer(postId)) return void server.toggleRepost(postId);
  const d = read();
  const has = d.posts.some((p) => p.repostOf === postId);
  write({
    ...d,
    posts: has
      ? d.posts.filter((p) => p.repostOf !== postId)
      : [...d.posts, { id: newId(), at: Date.now(), text: "", repostOf: postId }],
  });
}

/** Deletes one of your posts (and its reposts and your comments on it). */
export function deletePost(postId: string) {
  if (onServer(postId)) return void server.deletePost(postId);
  const d = read();
  write({
    ...d,
    posts: d.posts.filter((p) => p.id !== postId && p.repostOf !== postId),
    comments: d.comments.filter((c) => c.postId !== postId),
  });
}

/** Deletes one of your comments, and the replies under it. */
export function deleteComment(commentId: string) {
  if (onServer(commentId) && isServerComment(commentId)) return void server.deleteComment(commentId);
  const d = read();
  const gone = new Set([commentId]);
  for (let grew = true; grew; ) {
    grew = false;
    for (const c of d.comments)
      if (c.replyTo && gone.has(c.replyTo) && !gone.has(c.id)) {
        gone.add(c.id);
        grew = true;
      }
  }
  write({ ...d, comments: d.comments.filter((c) => !gone.has(c.id)) });
}

export function markNotificationsSeen() {
  const d = read();
  write({ ...d, seenAt: Date.now() });
}

export function addComment(postId: string, text: string, replyTo?: string) {
  if (onServer(postId)) return void server.addComment(postId, text, replyTo);
  const d = read();
  const c: MyComment = { id: newId(), at: Date.now(), postId, text, ...(replyTo ? { replyTo } : {}) };
  write({ ...d, comments: [...d.comments, c] });
}

/** Takes back one of your open proposals (when the club allows it). */
export function cancelProposal(id: string) {
  if (money.live()) return void report(money.cancel(id));
  const d = read();
  write({ ...d, canceled: { ...(d.canceled ?? {}), [id]: Date.now() } });
}

/** Records your confirmed vote on a proposal. */
export function castVote(proposalId: string, choice: "yes" | "no" | "skip") {
  if (money.live()) return void report(money.vote(proposalId, choice));
  const d = read();
  write({ ...d, votes: { ...d.votes, [proposalId]: choice } });
}

export function timeLabel(at: number) {
  return new Date(at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

/** Fills a trade in your own account at the given price. */
export function addTrade(t: Omit<MyTrade, "id" | "at">) {
  if (money.live()) return void report(money.trade(t));
  const d = read();
  write({ ...d, trades: [...d.trades, { ...t, id: newId(), at: Date.now() }] });
}

/** Places a trade and waits for it: the price it filled at, or why it didn't. */
export async function placeTrade(t: Omit<MyTrade, "id" | "at">): Promise<{ price?: number; error?: string }> {
  if (!money.live()) {
    addTrade(t);
    return { price: t.price };
  }
  const { data, error } = await money.trade(t);
  if (error) return { error };
  return { price: (data ? money.filledPrice(data) : undefined) ?? t.price };
}

/** Adds or removes a stock from your watchlist. `current` is the list shown now. */
export function toggleWatch(item: { symbol: string; name: string }, current: { symbol: string; name: string }[]) {
  const d = read();
  const list = d.watchlist ?? current;
  const has = list.some((w) => w.symbol === item.symbol);
  write({ ...d, watchlist: has ? list.filter((w) => w.symbol !== item.symbol) : [item, ...list] });
}

/** Starts or joins a club. Returns its slug. */
export function addClub(c: Omit<MyClub, "at" | "code" | "slug"> & { slug?: string; code?: string }) {
  const d = read();
  const base = c.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "club";
  const slug = c.slug ?? `${base}-${newId().slice(0, 4)}`;
  const code = c.code ?? newId().slice(0, 6).toUpperCase();
  write({
    ...d,
    myClubs: [...d.myClubs.filter((m) => m.slug !== slug), { ...c, slug, code, at: Date.now() }],
    left: d.left.filter((l) => l !== slug),
  });
  return slug;
}

/**
 * Leaves a club: it's removed here. Your part of each stock moves to your own
 * account and your part of the cash to your buying power; `payout` is what
 * they're worth together.
 */
export function leaveClub(slug: string, payout = 0, stocks: { symbol: string; name: string; shares: number; price: number }[] = []) {
  if (money.live()) return void report(money.leave(slug));
  const d = read();
  const club = d.myClubs.find((m) => m.slug === slug);
  const at = Date.now();
  write({
    ...d,
    trades: club?.paidIn ? [...d.trades, ...stocks.map((s) => ({ ...s, id: newId(), at, from: club.name }))] : d.trades,
    myClubs: d.myClubs.filter((m) => m.slug !== slug),
    left: club ? d.left : [...new Set([...d.left, slug])],
    payouts: club?.paidIn
      ? [...(d.payouts ?? []), { slug, name: club.name, paidIn: club.paidIn - (club.adds ?? []).reduce((v, a) => v + a.amount, 0), adds: club.adds, joinedAt: club.at, amount: payout, at }]
      : d.payouts,
  });
}

/**
 * Takes part of your money out of a club and stays in it. That part of each
 * stock (`stocks`) and of the cash moves to your own account, and your stake
 * shrinks to match. `total` is the club's whole value now.
 */
export async function withdrawFromClub(
  slug: string,
  amount: number,
  total: number,
  share: number,
  stocks: { symbol: string; name: string; shares: number; price: number }[],
): Promise<{ error?: string }> {
  if (money.live()) return money.withdraw(slug, amount);
  const d = read();
  const club = d.myClubs.find((m) => m.slug === slug);
  if (!club) return { error: "Club not found." };
  const at = Date.now();
  const part = amount / total;
  write({
    ...d,
    trades: [...d.trades, ...stocks.map((s) => ({ ...s, id: newId(), at, from: club.name }))],
    withdrawals: [...(d.withdrawals ?? []), { slug, name: club.name, amount, at }],
    myClubs: d.myClubs.map((m) =>
      m.slug === slug
        ? {
            ...m,
            share: (share - part) / (1 - part),
            trades: [...(m.trades ?? []), ...stocks.map((s) => ({ symbol: s.symbol, shares: -s.shares, price: s.price, at, movedTo: "you" }))],
            deposits: [...(m.deposits ?? []), { amount: -amount, t: at }],
          }
        : m,
    ),
  });
  return {};
}

/**
 * Adds money to a club you're in. It buys more of each stock (`stocks`) in the
 * club's mix, the cash part stays cash, and your stake grows to match. `total`
 * is the club's whole value before.
 */
export async function addToClub(
  slug: string,
  amount: number,
  total: number,
  share: number,
  stocks: { symbol: string; shares: number; price: number }[],
): Promise<{ error?: string }> {
  if (money.live()) return money.addMoney(slug, amount);
  const d = read();
  if (!d.myClubs.some((m) => m.slug === slug)) return { error: "Club not found." };
  const at = Date.now();
  write({
    ...d,
    myClubs: d.myClubs.map((m) =>
      m.slug === slug
        ? {
            ...m,
            paidIn: (m.paidIn ?? 0) + amount,
            adds: [...(m.adds ?? []), { amount, t: at, worth: total }],
            share: (share * total + amount) / (total + amount),
            trades: [...(m.trades ?? []), ...stocks.map((s) => ({ ...s, at }))],
            deposits: [...(m.deposits ?? []), { amount, t: at }],
          }
        : m,
    ),
  });
  return {};
}

/** Comes back to a sample club you left. */
export function rejoinClub(slug: string) {
  const d = read();
  write({ ...d, left: d.left.filter((l) => l !== slug) });
}

export function addInvite(slug: string, name: string) {
  const d = read();
  const list = d.invites[slug] ?? [];
  if (list.includes(name)) return;
  write({ ...d, invites: { ...d.invites, [slug]: [...list, name] } });
}

/** Notes when a passed trade proposal was carried out, so it stays put. */
export function markExecuted(ids: string[]) {
  const d = read();
  const fresh = ids.filter((id) => !d.executed[id]);
  if (!fresh.length) return;
  const now = Date.now();
  write({ ...d, executed: { ...d.executed, ...Object.fromEntries(fresh.map((id) => [id, now])) } });
}

/** Follows or unfollows someone. `current` is who you follow now. */
export function toggleFollow(handle: string, current: string[]) {
  if (server.live() && !findPerson(handle)) return void server.toggleFollow(handle);
  const d = read();
  const list = d.follows ?? current.filter((h) => findPerson(h));
  write({ ...d, follows: list.includes(handle) ? list.filter((h) => h !== handle) : [...list, handle] });
}

/** Follows or unfollows a ticker on Social. */
export function toggleTickerFollow(symbol: string) {
  if (server.live()) return void server.toggleTickerFollow(symbol);
  const d = read();
  const list = d.tickerFollows ?? [];
  write({ ...d, tickerFollows: list.includes(symbol) ? list.filter((s) => s !== symbol) : [...list, symbol] });
}

/** The tester code for $10,000 in paper money. Checked on the device until accounts exist. */
export const PAPER_CODE = "CACTUS10K";
export const PAPER_AMOUNT = 10_000;

/**
 * Redeems the paper-money code: once per account. With the server on, the
 * server checks the code and keeps the one-per-account record, so it holds
 * after a reset or on a new phone.
 */
export async function redeemCode(code: string): Promise<"ok" | "used" | "invalid" | "error"> {
  if (backendOn) {
    const { data, error } = await supabase().rpc("redeem_code", { code });
    if (error) return "error";
    const r = data as { status: "ok" | "used" | "invalid"; redeemed_at?: string };
    if (r.redeemed_at) setRedeemedAt(Date.parse(r.redeemed_at));
    return r.status;
  }
  const d = read();
  if (d.redeemedAt) return "used";
  if (code.trim().toUpperCase().replace(/\s+/g, "") !== PAPER_CODE) return "invalid";
  write({ ...d, redeemedAt: Date.now() });
  return "ok";
}

/** Adds turned-down join requests dismissed on another device. */
export function mergeDismissed(ids: string[]) {
  const d = read();
  const have = new Set(d.dismissed ?? []);
  if (ids.every((id) => have.has(id))) return;
  write({ ...d, dismissed: [...new Set([...(d.dismissed ?? []), ...ids])].slice(-50) });
}

/** Records when the server says this account redeemed its code. */
export function setRedeemedAt(at: number | undefined) {
  const d = read();
  if (d.redeemedAt === at) return;
  write({ ...d, redeemedAt: at });
}

/** Asks to join a club with an amount; it's held from your buying power while members vote. */
export function requestJoin(slug: string, amount: number) {
  // Server clubs are joined by code: see joinByCode in club-server.
  const d = read();
  const list = (d.joinRequests ?? []).filter((r) => r.slug !== slug);
  write({ ...d, joinRequests: [...list, { id: `join-${slug}-${newId().slice(0, 4)}`, slug, amount, at: Date.now() }] });
}

/** Withdraws a join request (or clears a turned-down one); the money is yours again. */
export function cancelJoin(id: string) {
  if (money.live()) {
    const r = moneyRequests().find((x) => x.id === id);
    if (r?.server?.state === "declined") {
      const d = read();
      const dismissed = [...new Set([...(d.dismissed ?? []), id])].slice(-50);
      write({ ...d, dismissed });
      // Saved on the account too, so it stays dismissed on every device.
      void import("./server-sync").then((s) => s.saveDismissed(dismissed));
      return;
    }
    return void report(money.cancelJoin(id));
  }
  const d = read();
  write({ ...d, joinRequests: (d.joinRequests ?? []).filter((r) => r.id !== id) });
}

/** Members turned a request down: the hold is released, the request stays to show why. */
export function declineJoin(id: string) {
  const d = read();
  write({ ...d, joinRequests: (d.joinRequests ?? []).map((r) => (r.id === id ? { ...r, status: "declined" as const } : r)) });
}

/** Members approved: you're in, with your money in the club's cash. */
export function approveJoin(id: string, club: Omit<MyClub, "code"> & { code: string }) {
  const d = read();
  if (!(d.joinRequests ?? []).some((r) => r.id === id)) return;
  write({
    ...d,
    joinRequests: (d.joinRequests ?? []).filter((r) => r.id !== id),
    myClubs: [...d.myClubs.filter((m) => m.slug !== club.slug), club],
    left: d.left.filter((l) => l !== club.slug),
  });
}
