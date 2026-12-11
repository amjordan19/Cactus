// Saves each catalog stock's market value (in millions of dollars, from
// Finnhub's company profile) to src/lib/market-caps.json, for the "Largest"
// sort on sector pages. It changes slowly, so run it by hand now and then:
//   node scripts/fetch-market-caps.mjs   (FINNHUB_API_KEY or FINNHUB_PROXY_AUTH=1)
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const out = fileURLToPath(new URL("../src/lib/market-caps.json", import.meta.url));
const catalog = JSON.parse(readFileSync(new URL("../src/lib/catalog.json", import.meta.url), "utf8"));
const symbols = [...new Set(catalog.sectors.flatMap((s) => s.stocks.map(([sym]) => sym)))];
const envFile = fileURLToPath(new URL("../.env.local", import.meta.url));
if (!process.env.FINNHUB_API_KEY && existsSync(envFile)) process.loadEnvFile(envFile);
const key = process.env.FINNHUB_API_KEY;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const caps = existsSync(out) ? JSON.parse(readFileSync(out, "utf8")) : {};

for (const [i, symbol] of symbols.entries()) {
  if (i) await sleep(1300); // stays under 60 calls a minute
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch(`https://finnhub.io/api/v1/stock/profile2?symbol=${symbol}`, {
      headers: key ? { "X-Finnhub-Token": key } : {},
    });
    if (res.status === 429) {
      await sleep(5000 * (attempt + 1));
      continue;
    }
    const p = res.ok ? await res.json() : {};
    if (p.marketCapitalization) caps[symbol] = Math.round(p.marketCapitalization);
    break;
  }
}
const sorted = Object.fromEntries(Object.entries(caps).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(out, JSON.stringify(sorted, null, 2) + "\n");
console.log(`Market values saved for ${Object.keys(caps).length} of ${symbols.length} stocks`);
