// Browser check for the club tiles on Home: seeds a flat new club and a big
// club, opens Home at phone to wide-desktop widths, and fails if any club
// chart is drawn outside its tile. Needs Playwright and a running app:
//   npm run dev   (in another terminal)
//   BASE_URL=http://localhost:3000 npm run check:layout
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require("playwright"));
} catch {
  console.error("check:layout needs Playwright (npm i -D playwright && npx playwright install chromium).");
  process.exit(1);
}
const base = process.env.BASE_URL ?? "http://localhost:3000";
const now = Date.now();
const data = {
  myClubs: [
    { slug: "flat", name: "A flat new club", members: ["You"], start: 15154.5, at: now - 864e5, code: "FLAT", paidIn: 15154.5 },
    {
      slug: "big",
      name: "A club with a long name and a big value",
      members: ["You", "Sam"],
      start: 2_000_000,
      at: now - 5 * 864e5,
      code: "BIGG",
      paidIn: 1_000_000,
      trades: [{ symbol: "AAPL", shares: 3000, price: 200, at: now - 4 * 864e5 }],
    },
  ],
};
const problems = [];
const browser = await chromium.launch();
for (const width of [320, 390, 640, 768, 900, 1024, 1100, 1280, 1440, 1920, 2560]) {
  const ctx = await browser.newContext({ viewport: { width, height: 1000 } });
  await ctx.addInitScript((d) => localStorage.setItem("cactus.data.v1", JSON.stringify(d)), data);
  const page = await ctx.newPage();
  await page.goto(`${base}/individual`, { waitUntil: "networkidle" });
  await page.waitForSelector("[data-club-tile] svg path", { state: "attached" });
  const bad = await page.evaluate(() =>
    [...document.querySelectorAll("[data-club-tile]")].flatMap((tile) => {
      const t = tile.getBoundingClientRect();
      const s = tile.querySelector("svg path").closest("svg").getBoundingClientRect();
      const out = s.left < t.left - 0.5 || s.right > t.right + 0.5 || s.top < t.top - 0.5 || s.bottom > t.bottom + 0.5;
      return out ? [`${tile.querySelector("p")?.textContent}: chart ${Math.round(s.left)}-${Math.round(s.right)}, tile ${Math.round(t.left)}-${Math.round(t.right)}`] : [];
    }),
  );
  for (const b of bad) problems.push(`${width}px wide: ${b}`);
  await ctx.close();
}
await browser.close();
if (problems.length) {
  console.error("Club charts drawn outside their tiles:\n- " + problems.join("\n- "));
  process.exit(1);
}
console.log("Club charts stay inside their tiles at every width.");
