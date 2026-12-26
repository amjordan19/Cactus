import { backendOn, supabase, SUPABASE_KEY, SUPABASE_URL } from "./backend";

/**
 * Feedback from testers: sent from the app's Feedback button or the website,
 * read by moderators in Settings. The rules are enforced by the database
 * (supabase/migrations/0022_feedback.sql).
 */

export type FeedbackKind = "broken" | "idea";
/** A screenshot as JPEG data URLs: a small one for the list and the full one. */
export type Shot = { thumb: string; full: string };

export type FeedbackRow = {
  id: string;
  kind: FeedbackKind | "website";
  body: string;
  page: string;
  device: string;
  at: string;
  thumb: string | null;
  /** Empty for feedback from the website. */
  name: string | null;
  handle: string | null;
  email: string | null;
};
export type FeedbackList = { new: number; done: number; rows: FeedbackRow[] };

/** What went wrong, in plain words, or null. */
type Result = Promise<string | null>;
type Failure = { message?: string; code?: string } | null;

/** P0001: words written for people, from the function itself. */
function words(e: Failure): string | null {
  if (!e) return null;
  if (e.code === "P0001" && e.message) return e.message;
  if (/failed to fetch|load failed|networkerror/i.test(e.message ?? "")) return "Can't reach Cactus. Check your connection.";
  return "That didn't work. Try again in a minute.";
}

async function call(fn: string, args: Record<string, unknown>): Result {
  if (!backendOn) return words({});
  return words((await supabase().rpc(fn, args)).error);
}

export const sendFeedback = (kind: FeedbackKind, body: string, page: string, shot: Shot | null): Result =>
  call("send_feedback", { kind, body, page, device: deviceName(navigator.userAgent), thumb: shot?.thumb ?? null, shot: shot?.full ?? null });

/** From the website, where nobody is signed in. A plain request, so the page doesn't load the app's server library. */
export async function sendSiteFeedback(body: string, email: string): Result {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/send_site_feedback`, {
      method: "POST",
      headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ body, email: email.trim() || null, device: deviceName(navigator.userAgent) }),
    });
    return res.ok ? null : words((await res.json()) as Failure);
  } catch {
    return "Can't reach Cactus. Check your connection.";
  }
}

export async function loadFeedback(done: boolean): Promise<FeedbackList | null> {
  const { data, error } = await supabase().rpc("mod_feedback", { done });
  return error ? null : (data as FeedbackList);
}

export async function loadShot(id: string): Promise<string | null> {
  const { data } = await supabase().rpc("mod_feedback_shot", { feedback: id });
  return (data as string | null) ?? null;
}

export const setFeedbackDone = (id: string, done: boolean) => call("mod_feedback_done", { feedback: id, done });
export const deleteFeedback = (id: string) => call("mod_feedback_delete", { feedback: id });

/** Only the part of the app, never which club, chat or person. */
export function pageName(path: string): string {
  const [a, b] = path.split("/").filter(Boolean);
  if (a === "stocks" && b) return `Stock page, ${decodeURIComponent(b)}`;
  if (a === "clubs") return b === "new" ? "New club" : b === "join" ? "Join a club" : b ? "Club page" : "Clubs";
  if (a === "people") return "Profile";
  if (a === "messages") return b ? "Chat" : "Messages";
  if (!a || a === "individual") return "Home";
  return a.charAt(0).toUpperCase() + a.slice(1);
}

/** "iPhone, Safari", from the browser's description of itself. */
export function deviceName(ua: string): string {
  const device = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android" : /Macintosh/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : /CrOS/.test(ua) ? "Chromebook" : /Linux/.test(ua) ? "Linux" : "Unknown";
  const browser = /Edg/.test(ua) ? "Edge" : /SamsungBrowser/.test(ua) ? "Samsung Internet" : /Firefox|FxiOS/.test(ua) ? "Firefox" : /Chrome|CriOS/.test(ua) ? "Chrome" : /Safari/.test(ua) ? "Safari" : /iPhone|iPad/.test(ua) ? "Home Screen app" : "";
  return browser ? `${device}, ${browser}` : device;
}

/** Shrinks a picture and makes it a JPEG, which also drops its location and other hidden details. */
export async function readShot(file: File): Promise<Shot | null> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const jpeg = (side: number, quality: number) => {
      const scale = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(img.naturalWidth * scale));
      c.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const g = c.getContext("2d")!;
      g.fillStyle = "#fff";
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL("image/jpeg", quality);
    };
    let full = jpeg(1600, 0.8);
    if (full.length > 1_400_000) full = jpeg(1100, 0.6);
    return { thumb: jpeg(280, 0.7), full };
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}
