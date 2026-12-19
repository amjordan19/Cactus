import { liveQuotesFor } from "@/lib/market-data";

/**
 * Latest prices for up to 30 tickers: /api/quotes?symbols=AAPL,SOFI.
 * Each ticker is fetched at most once a minute on the server, however many
 * people ask, so the free plan's 60 calls a minute go a long way.
 */
export async function GET(req: Request) {
  const raw = new URL(req.url).searchParams.get("symbols") ?? "";
  const symbols = [...new Set(raw.toUpperCase().split(",").map((s) => s.trim()))].filter((s) => /^[A-Z]{1,5}$/.test(s)).slice(0, 30);
  const got = await liveQuotesFor(symbols);
  const quotes = Object.fromEntries(
    Object.entries(got).map(([s, q]) => [s, { price: q.price, prevClose: q.prevClose, open: q.open, high: q.high, low: q.low, t: q.at }]),
  );
  return Response.json({ quotes }, { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=30" } });
}
