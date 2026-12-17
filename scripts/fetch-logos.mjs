// Downloads each catalog company's logo (from Finnhub's company profile),
// shrinks it to 96px (sharp on phone screens) and saves them all in
// src/lib/logos.json as WebP data URLs,
// so the app and the single-file preview can show them offline.
// Run by hand: FINNHUB_PROXY_AUTH=1 node scripts/fetch-logos.mjs
// Add --all to fetch every logo again, not only the missing ones.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const out = fileURLToPath(new URL("../src/lib/logos.json", import.meta.url));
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
const again = process.argv.includes("--all");
// With --all a logo that fails to download keeps its old copy.
const logos = existsSync(out) ? JSON.parse(readFileSync(out, "utf8")) : {};

async function logoUrl(symbol, attempt = 0) {
  const res = await fetch(`https://finnhub.io/api/v1/stock/profile2?symbol=${symbol}`, {
    headers: key ? { "X-Finnhub-Token": key } : {},
    signal: AbortSignal.timeout(8000),
  });
  if (res.status === 429 && attempt < 6) {
    await sleep(5000 * (attempt + 1));
    return logoUrl(symbol, attempt + 1);
  }
  if (!res.ok) return null;
  return (await res.json()).logo || null;
}

async function one(symbol) {
  if (logos[symbol] && !again) return;
  const url = await logoUrl(symbol);
  if (!url) return;
  const img = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!img.ok) return;
  const png = await sharp(Buffer.from(await img.arrayBuffer()))
    .resize(96, 96, { fit: "contain", background: { r: 255, g: 255, b: 255, alpha: 0 } })
    .webp({ quality: 86 })
    .toBuffer();
  logos[symbol] = `data:image/webp;base64,${png.toString("base64")}`;
}

for (let i = 0; i < symbols.length; i += 10) {
  if (i) await sleep(12000);
  await Promise.allSettled(symbols.slice(i, i + 10).map(one));
  process.stdout.write(`${Object.keys(logos).length} `);
}
writeFileSync(out, JSON.stringify(logos) + "\n");
console.log(`\nLogos saved for ${Object.keys(logos).length} of ${symbols.length}`);
