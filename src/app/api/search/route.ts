import { liveSearch } from "@/lib/market-data";

/** Ticker / company lookup for the Search page. The key stays on the server. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 1 || q.length > 40) return Response.json({ results: [] });
  const results = await liveSearch(q);
  return Response.json({ results: results ?? [] });
}
