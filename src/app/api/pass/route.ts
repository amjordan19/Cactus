import { cookies } from "next/headers";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/backend";
import { makePass, PASS, PASS_SECONDS } from "@/lib/pass";

const reply = (status: number, body: object) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Trades your sign-in for a pass to the full app, if the database says you're not waiting. */
export async function POST(req: Request) {
  const auth = req.headers.get("authorization") ?? "";
  if (!/^Bearer [\w-]+\.[\w-]+\.[\w-]+$/.test(auth)) return reply(401, { open: false });
  let res: Response;
  try {
    res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/waiting_room`, {
      method: "POST",
      headers: { apikey: SUPABASE_KEY, Authorization: auth, "Content-Type": "application/json" },
      body: "{}",
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    return reply(503, { open: false });
  }
  const jar = await cookies();
  if (res.status >= 500) return reply(503, { open: false });
  const room = res.ok ? ((await res.json()) as { waiting?: boolean }) : null;
  if (room?.waiting !== false) {
    jar.delete(PASS);
    return reply(res.ok ? 200 : 401, { open: false });
  }
  jar.set(PASS, makePass(), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && !!process.env.VERCEL, path: "/", maxAge: PASS_SECONDS });
  return reply(200, { open: true });
}

/** Signing out hands it back. */
export async function DELETE() {
  (await cookies()).delete(PASS);
  return reply(200, { open: false });
}
