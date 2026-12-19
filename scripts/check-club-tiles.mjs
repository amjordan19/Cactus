// Guards the small club charts on Home (Your clubs) and the Clubs page. The
// tile's chart used to have a fixed width that could not shrink, so in the
// narrow desktop column it was drawn outside the tile, across into the New
// club tile. This fails the build if the pieces that keep it inside drift,
// and draws the chart with flat and short data to check the line stays in
// its box. Run by `npm run lint` and before every build.
// For a real browser check at many widths, see check-club-tiles-layout.mjs.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p) =>
  readFileSync(`${root}${p}`, "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:"'`])\/\/.*$/gm, "$1");
const problems = [];
const fail = (msg) => problems.push(msg);

// 1. Both club cards clip what they hold, may shrink in a grid, and size the
//    chart with a box that can shrink (the chart fills that box).
const cards = read("src/components/portfolio/club-cards.tsx");
for (const name of ["ClubTile", "ClubCard"]) {
  const body = cards.match(new RegExp(`export function ${name}\\b[\\s\\S]*?\\n}\\n`))?.[0];
  if (!body) {
    fail(`club-cards.tsx: ${name} not found.`);
    continue;
  }
  const link = body.match(/<Link[\s\S]*?className="([^"]*)"/)?.[1] ?? "";
  for (const c of ["overflow-hidden", "min-w-0"]) if (!link.split(/\s+/).includes(c)) fail(`${name}: the card must keep "${c}".`);
  const box = body.match(/<div data-club-spark className="([^"]*)">\s*<Spark [^>]*\bfill\b[^>]*\/>/)?.[1];
  if (box === undefined) fail(`${name}: the chart must be <Spark fill /> inside a <div data-club-spark> box.`);
  else {
    const cls = box.split(/\s+/);
    if (!cls.includes("min-w-0")) fail(`${name}: the chart box must keep "min-w-0".`);
    if (cls.includes("shrink-0") || cls.some((c) => /^(min-w|basis)-(?!0$)/.test(c))) fail(`${name}: the chart box must be able to shrink.`);
  }
}

// 2. The tile grid must not force columns narrower than a tile can hold.
const tiles = read("src/components/portfolio/book-sections.tsx").match(/export function ClubTiles\b[\s\S]*?\n}\n/)?.[0] ?? "";
if (/sm:grid-cols-\d/.test(tiles)) fail("ClubTiles: use an auto-fill grid with a minimum tile width, not a fixed column count.");

// 3. Draw the chart with flat, short and broken data: every point must be a
//    number inside the 64x24 box, and a flat line must span the full width.
const out = await build({
  stdin: {
    contents: `import { Spark } from "@/components/portfolio/sections"; import { renderToStaticMarkup } from "react-dom/server"; import { createElement } from "react";
      export const draw = (values) => renderToStaticMarkup(createElement(Spark, { values, up: true, fill: true }));`,
    resolveDir: root,
    loader: "tsx",
  },
  bundle: true,
  platform: "node",
  format: "cjs",
  write: false,
  jsx: "automatic",
  alias: { "@": `${root}src` },
  external: ["react", "react-dom", "next", "lucide-react"],
  loader: { ".json": "json" },
  logLevel: "silent",
});
// Written inside node_modules so the bundle finds react there.
const tmp = `${root}node_modules/.cache/check-club-tiles.cjs`;
mkdirSync(`${root}node_modules/.cache`, { recursive: true });
writeFileSync(tmp, out.outputFiles[0].text);
const { draw } = createRequire(import.meta.url)(tmp);
const cases = {
  flat: [15154.5, 15154.5, 15154.5],
  "two points": [100, 100],
  "one point": [100],
  empty: [],
  zero: [0, 0, 0],
  "with a gap": [100, NaN, 101, Infinity],
  moving: [100, 140, 90, 120],
};
for (const [label, values] of Object.entries(cases)) {
  const svg = draw(values);
  const box = svg.match(/viewBox="0 0 (\d+) (\d+)"/);
  const d = svg.match(/ d="([^"]*)"/)?.[1] ?? "";
  const pts = [...d.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
  if (!box || !/\bsize-full\b/.test(svg)) fail(`Spark (${label}): with fill it must be a size-full svg with a viewBox.`);
  if (pts.length < 2 || /NaN|Infinity/.test(d)) {
    fail(`Spark (${label}): bad line "${d}".`);
    continue;
  }
  const [w, h] = [Number(box?.[1]), Number(box?.[2])];
  if (pts.some(([x, y]) => x < 0 || x > w || y < 0 || y > h)) fail(`Spark (${label}): line leaves its ${w}x${h} box: "${d}".`);
  if (pts[0][0] !== 0 || pts.at(-1)[0] !== w) fail(`Spark (${label}): line must run from 0 to ${w}.`);
}

if (problems.length) {
  console.error("Club chart check failed:\n- " + problems.join("\n- "));
  process.exit(1);
}
