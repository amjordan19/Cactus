import { liveProfile } from "@/lib/market-data";

/**
 * A company's logo, for stocks the app has none saved for. Kept a week at
 * the edge, so each logo costs one data call a week. 404 when there's none
 * (most funds), and the app shows the ticker instead.
 */
export async function GET(_req: Request, { params }: RouteContext<"/api/logo/[symbol]">) {
  const symbol = decodeURIComponent((await params).symbol).toUpperCase();
  const none = () => new Response(null, { status: 404, headers: { "Cache-Control": "public, max-age=86400, s-maxage=604800" } });
  if (!/^[A-Z]{1,5}$/.test(symbol)) return none();
  const logo = (await liveProfile(symbol))?.logo;
  if (!logo || !logo.startsWith("https://")) return none();
  try {
    const res = await fetch(logo, { signal: AbortSignal.timeout(8000) });
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !type.startsWith("image/")) return none();
    return new Response(await res.arrayBuffer(), {
      headers: { "Content-Type": type, "Cache-Control": "public, max-age=604800, s-maxage=604800, stale-while-revalidate=604800" },
    });
  } catch {
    return none();
  }
}
