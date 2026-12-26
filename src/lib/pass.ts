import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * The pass to the full app: a signed cookie the server hands out after the
 * database says you're not in the waiting room. src/proxy.ts checks it before
 * any page or data with prices leaves the server.
 */
export const PASS = "cactus-pass";
/** Renewed whenever the app checks your account, so this only limits how long a stale one works. */
export const PASS_SECONDS = 12 * 60 * 60;

// The market data key doubles as the signing secret: it's already private to
// the server, and without it there are no real prices to protect.
const secret = () => `cactus-pass:${process.env.FINNHUB_API_KEY || "local"}`;
const sign = (until: string) => createHmac("sha256", secret()).update(until).digest("base64url");

export function makePass() {
  const until = String(Math.floor(Date.now() / 1000) + PASS_SECONDS);
  return `${until}.${sign(until)}`;
}

export function validPass(pass: string | undefined) {
  const [until, mark] = (pass ?? "").split(".");
  if (!until || !mark || !(Number(until) > Date.now() / 1000)) return false;
  const a = Buffer.from(mark);
  const b = Buffer.from(sign(until));
  return a.length === b.length && timingSafeEqual(a, b);
}
