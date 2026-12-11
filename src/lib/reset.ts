/** Wipes everything Cactus saved on this device (session, trades, clubs, settings, drafts) and reopens the splash. */
export function resetApp() {
  for (const store of [localStorage, sessionStorage])
    for (const k of Object.keys(store)) if (k.startsWith("cactus.") && k !== "cactus.fresh") store.removeItem(k);
  // Full reload so no in-memory copy of the old data survives.
  if ((window as { __cactusMockup?: boolean }).__cactusMockup) {
    location.hash = "#welcome";
    location.reload();
  } else location.replace("/welcome");
}
