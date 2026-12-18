// Guards the iPhone status bar strip (the band behind the time and battery
// in the home-screen app). It must match the chosen mode: white in light,
// black in dark, sand in desert. Several separate things feed that strip,
// and each one has broken it before, so this fails the build if any of
// them drifts. Run by `npm run lint` and before every build.
import { readFileSync } from "node:fs";

// Comments are dropped so a note about a setting never counts as the setting.
const read = (p) =>
  readFileSync(new URL(`../${p}`, import.meta.url), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:"'`])\/\/.*$/gm, "$1");
const problems = [];
const fail = (msg) => problems.push(msg);

// 1. The manifest must not fix a color: iPhone copies it in at install.
const manifest = read("src/app/manifest.ts");
if (/theme_color\s*:/.test(manifest)) fail("src/app/manifest.ts sets theme_color (paints the strip one color in every mode).");

// 2. Next must not own the theme-color tag (it resets it on navigation),
//    and the status bar keeps its own strip ("default").
const layout = read("src/app/layout.tsx");
if (/themeColor\s*:/.test(layout)) fail("src/app/layout.tsx sets viewport.themeColor (Next would reset the tag to one color).");
const style = layout.match(/statusBarStyle\s*:\s*"([^"]+)"/);
if (!style || style[1] !== "default") fail('src/app/layout.tsx must keep appleWebApp.statusBarStyle "default".');
if (!layout.includes("visualBootScript")) fail("src/app/layout.tsx no longer runs visualBootScript in <head>.");

// 3. The splash must not touch theme-color (iPhone reads it at launch).
for (const f of ["src/components/auth/splash.tsx"]) {
  if (/theme-color|themeColor/.test(read(f))) fail(`${f} touches theme-color.`);
}

// 4. Every mode's strip color equals that mode's page background, and the
//    page root (not just body) is painted with it.
const css = read("src/app/globals.css");
const bgOf = (selector) => {
  const esc = selector.replace(/[[\]"().*]/g, (c) => `\\${c}`);
  const block = css.match(new RegExp(`(?:^|\\n)${esc}\\s*\\{([^}]*)\\}`));
  return block?.[1].match(/--background:\s*(#[0-9a-fA-F]{3,8})/)?.[1].toLowerCase();
};
const backgrounds = {
  light: bgOf(":root"),
  dark: bgOf(':root[data-theme="dark"]'),
  desert: bgOf(':root[data-theme="desert"]'),
};
const store = read("src/lib/settings-store.ts");
const barsSrc = store.match(/THEME_BARS[^=]*=\s*(\{[^}]*\})/)?.[1];
if (!barsSrc) fail("src/lib/settings-store.ts: THEME_BARS not found.");
const bars = barsSrc ? Function(`return (${barsSrc})`)() : {};
for (const [mode, bg] of Object.entries(backgrounds)) {
  if (!bg) fail(`globals.css: no --background found for ${mode} mode.`);
  else if ((bars[mode] ?? "").toLowerCase() !== bg) fail(`THEME_BARS.${mode} is ${bars[mode]} but the ${mode} background is ${bg}.`);
}
if (!/\nhtml\s*\{[^}]*background-color:\s*var\(--background\)/.test(css)) fail("globals.css: html must have background-color: var(--background).");
if (!/:root\[data-theme="dark"\]\s*\{[^}]*color-scheme:\s*dark/.test(css)) fail('globals.css: dark mode must set color-scheme: dark.');

if (problems.length) {
  console.error("Status bar check failed:\n- " + problems.join("\n- "));
  process.exit(1);
}
console.log("Status bar check passed (light, dark, desert).");
