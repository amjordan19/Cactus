import { NextResponse, type NextRequest } from "next/server";
import { PASS, validPass } from "@/lib/pass";

/**
 * Keeps the app, and every price in it, on the server until you have a pass
 * (src/lib/pass.ts). Everything is closed unless it's listed here, so a new
 * page or API starts out closed.
 */
const openPages = ["/", "/welcome", "/login", "/reset-password", "/start", "/open", "/terms", "/privacy", "/manifest.webmanifest", "/icon.svg", "/apple-icon.png", "/icon-192.png", "/icon-512.png", "/logo.svg", "/logo-mark.svg", "/favicon.ico", "/robots.txt", "/api/pass"];
const openFolders = ["/join", "/invite", "/waiting", "/brand", "/email", "/holiday", "/sample", "/site"];

const isOpen = (path: string) => openPages.includes(path) || openFolders.some((f) => path === f || path.startsWith(`${f}/`));

export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  // The single-file mockup is built from a local copy with the door open. Never on Vercel.
  if (process.env.CACTUS_GATE === "off" && !process.env.VERCEL) return NextResponse.next();
  if (isOpen(pathname) || validPass(req.cookies.get(PASS)?.value)) return NextResponse.next();
  if (pathname.startsWith("/api/")) return Response.json({ error: "Not open yet." }, { status: 401, headers: { "Cache-Control": "no-store" } });
  const to = new URL("/open", req.url);
  to.searchParams.set("to", pathname + search);
  const res = NextResponse.redirect(to);
  res.headers.set("Cache-Control", "no-store");
  return res;
}

export const config = { matcher: ["/((?!_next/static|_next/image).*)"] };
