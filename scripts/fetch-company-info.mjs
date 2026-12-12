// Saves a few facts per catalog stock for the Find stocks lists:
// IPO date (company profile), 52-week high/low and dividend yield (basic
// financials). Writes src/lib/company-info.json. Run by hand now and then:
// FINNHUB_PROXY_AUTH=1 NODE_USE_ENV_PROXY=1 node scripts/fetch-company-info.mjs
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const out = fileURLToPath(new URL("../src/lib/company-info.json", import.meta.url));
const catalog = JSON.parse(readFileSync(new URL("../src/lib/catalog.json", import.meta.url), "utf8"));
const symbols = [...new Set(catalog.sectors.flatMap((s) => s.stocks.map(([sym]) => sym)))];
const envFile = fileURLToPath(new URL("../.env.local", import.meta.url));
if (!process.env.FINNHUB_API_KEY && existsSync(envFile)) {
  try {
    process.loadEnvFile(envFile);
  } catch {}
}
const key = process.env.FINNHUB_API_KEY;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(path, attempt = 0) {
  const res = await fetch(`https://finnhub.io/api/v1${path}`, {
    headers: key ? { "X-Finnhub-Token": key } : {},
    signal: AbortSignal.timeout(8000),
  });
  if (res.status === 429 && attempt < 6) {
    await sleep(5000 * (attempt + 1));
    return get(path, attempt + 1);
  }
  return res.ok ? res.json() : null;
}

const info = {};
for (let i = 0; i < symbols.length; i += 5) {
  if (i) await sleep(11000);
  await Promise.allSettled(
    symbols.slice(i, i + 5).map(async (s) => {
      const [p, m] = await Promise.all([get(`/stock/profile2?symbol=${s}`), get(`/stock/metric?symbol=${s}&metric=all`)]);
      const x = m?.metric ?? {};
      info[s] = {
        ipo: p?.ipo || undefined,
        high52: x["52WeekHigh"] ?? undefined,
        low52: x["52WeekLow"] ?? undefined,
        divYield: x["dividendYieldIndicatedAnnual"] ?? x["currentDividendYieldTTM"] ?? undefined,
      };
    }),
  );
  process.stdout.write(`${Object.keys(info).length} `);
}
writeFileSync(out, JSON.stringify(info, null, 0) + "\n");
console.log(`\nSaved facts for ${Object.keys(info).length} of ${symbols.length}`);
