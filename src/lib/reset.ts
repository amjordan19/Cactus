import { backendOn, supabase } from "./backend";

/** Kept by a reset: the mockup's fresh-start stamp, and when this device last matched its backup. */
const KEEP = ["cactus.fresh", "cactus.sync"];

/**
 * Wipes everything Cactus saved on this device (session, trades, clubs,
 * settings, drafts) and reopens the splash. With the server on this also
 * signs you out; what the server keeps (your account, the redeemed code)
 * stays.
 */
export function resetApp() {
  if (backendOn) void supabase().auth.signOut({ scope: "local" });
  for (const store of [localStorage, sessionStorage])
    for (const k of Object.keys(store)) if (k.startsWith("cactus.") && !KEEP.includes(k)) store.removeItem(k);
  // The mockup's backup must not bring the old data back: the reset is now the newest change.
  try {
    localStorage.setItem("cactus.sync", String(Date.now()));
  } catch {}
  // Full reload so no in-memory copy of the old data survives.
  if ((window as { __cactusMockup?: boolean }).__cactusMockup) {
    location.hash = "#welcome";
    location.reload();
  } else location.replace("/welcome");
}
