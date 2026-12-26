import { SUPABASE_KEY, SUPABASE_URL } from "./backend";

/**
 * Sign-ups for the test, from the website at /join. The list can't be read
 * with the public key (supabase/migrations/0020_test_signups.sql): signing up
 * only gives back your own invite code, and only moderators see who's on it.
 */

/** Where the website lives, for link previews. */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://cactus-seven-delta.vercel.app";

export type JoinResult = { code: string } | { error: string };

/** Signs an email up. `invite` is the code of the friend who sent them here. */
export async function joinTest(email: string, invite?: string): Promise<JoinResult> {
  try {
    // A plain request, so the page doesn't load the whole app's server library.
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/join_test`, {
      method: "POST",
      headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ email, invite: invite ?? null }),
    });
    const body: unknown = await res.json();
    if (res.ok && typeof body === "string") return { code: body };
    // P0001: words written for people, from the function itself.
    const e = body as { code?: string; message?: string };
    return { error: e.code === "P0001" && e.message ? e.message : "That didn't work. Try again in a minute." };
  } catch {
    return { error: "Can't reach Cactus. Check your connection." };
  }
}
