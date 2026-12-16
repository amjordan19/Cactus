import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * The Cactus server (Supabase). The project URL and publishable key are
 * public by design: what anyone can read or change is decided by the
 * database's row-level security (supabase/migrations), not by hiding them.
 *
 * Set NEXT_PUBLIC_BACKEND=off to run on this device's data only, as the
 * single-file mockup does.
 */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://jasdvhmuebpwxbadeaar.supabase.co";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "sb_publishable__4c_4JYbnh4OqbTJDeoWAw_sMLnx9R-";

export const backendOn = process.env.NEXT_PUBLIC_BACKEND !== "off";

let client: SupabaseClient | null = null;

/** The browser's connection to the server. Only call it in the browser, with the backend on. */
export function supabase(): SupabaseClient {
  if (!client)
    client = createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: "cactus.auth" },
    });
  return client;
}

/** Plain-language text for an error from the server. */
export function friendlyError(e: { message?: string; code?: string } | null | undefined): string {
  const m = (e?.message ?? "").toLowerCase();
  if (!m) return "Something went wrong. Try again.";
  if (m.includes("invalid login credentials")) return "That email and password don't match an account.";
  if (m.includes("already registered") || m.includes("already been registered")) return "There's already an account with that email. Sign in instead.";
  if (m.includes("email not confirmed")) return "Confirm your email first: open the link we sent you.";
  if (m.includes("password should be") || m.includes("weak")) return "Pick a stronger password (at least 8 characters).";
  if (m.includes("rate limit") || m.includes("too many")) return "Too many tries. Wait a minute and try again.";
  if (m.includes("invalid totp") || m.includes("invalid code")) return "That code didn't work. Check your app and try again.";
  if (m.includes("failed to fetch") || m.includes("network")) return "Can't reach Cactus. Check your connection.";
  if (m.includes("duplicate key") && m.includes("handle")) return "That handle is taken.";
  return e?.message ?? "Something went wrong. Try again.";
}
