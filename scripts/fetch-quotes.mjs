// Saves a snapshot of real prices for the app's stocks to
// src/lib/live-quotes.json. The charts, holdings, clubs and totals are
// anchored to it so they match real prices. Runs before `dev` and `build`.
//
//   FINNHUB_API_KEY   key (also read from .env.local)
//   FINNHUB_PROXY_AUTH=1  a network proxy adds the key (cloud builds)
//   --if-missing      only write an empty file when none exists (postinstall)
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const out = fileURLToPath(new URL("../src/lib/live-quotes.json", import.meta.url));
const catalog = JSON.parse(readFileSync(new URL("../src/lib/catalog.json", import.meta.url), "utf8"));
const symbols = [...new Set(["SPY", "QQQ", "VTI", "AAPL", "MSFT", "NVDA", ...catalog.sectors.flatMap((s) => s.stocks.map(([sym]) => sym))])];

if (process.argv.includes("--if-missing")) {
  if (!existsSync(out)) writeFileSync(out, "{}\n");
  process.exit(0);
}

const envFile = fileURLToPath(new URL("../.env.local", import.meta.url));
if (!process.env.FINNHUB_API_KEY && existsSync(envFile)) {
  try {
    process.loadEnvFile(envFile);
  } catch {}
}
const key = process.env.FINNHUB_API_KEY;
const viaProxy = process.env.FINNHUB_PROXY_AUTH === "1";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function quote(symbol, attempt = 0) {
  const res = await fetch(`https://finnhub.io/api/v1/quote?symbol=${symbol}`, {
    headers: key ? { "X-Finnhub-Token": key } : {},
    signal: AbortSignal.timeout(8000),
  });
  if (res.status === 429 && attempt < 6) {
    await sleep(5000 * (attempt + 1));
    return quote(symbol, attempt + 1);
  }
  if (!res.ok) throw new Error(`${symbol}: HTTP ${res.status}`);
  const q = await res.json();
  if (!q.c) throw new Error(`${symbol}: no price`);
  return { price: q.c, prevClose: q.pc, open: q.o, high: q.h, low: q.l, t: q.t * 1000 };
}

let data = {};
if (key || viaProxy) {
  try {
    // Free keys allow 60 calls a minute: about 50 a minute leaves room for others.
    const quotes = {};
    for (let i = 0; i < symbols.length; i += 10) {
      if (i) await sleep(12000);
      const batch = symbols.slice(i, i + 10);
      const got = await Promise.allSettled(batch.map((s) => quote(s)));
      got.forEach((r, j) => {
        if (r.status === "fulfilled") quotes[batch[j]] = r.value;
      });
    }
    if (!quotes.SPY) throw new Error("no SPY price");
    data = { fetchedAt: Date.now(), quotes };
    console.log(`Real prices saved for ${Object.keys(quotes).length} of ${symbols.length} stocks`);
  } catch (e) {
    console.warn(`Couldn't get real prices (${e.message}); using sample prices.`);
  }
} else {
  console.log("No FINNHUB_API_KEY; using sample prices.");
}
writeFileSync(out, JSON.stringify(data, null, 2) + "\n");
