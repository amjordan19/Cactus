// Guards the iPhone status bar strip (the band behind the time and battery
// in the home-screen app). The app paints that band itself (.status-strip),
// because iPhone's own painting follows the PHONE's light/dark setting, not
// the app's. Several separate things feed it, and each one has broken it
// before, so this fails the build if any of them drifts. Run by
// `npm run lint` and before every build.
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
//    and the app draws under the status bar ("black-translucent") and
//    renders its own strip.
const layout = read("src/app/layout.tsx");
if (/themeColor\s*:/.test(layout)) fail("src/app/layout.tsx sets viewport.themeColor (Next would reset the tag to one color).");
const style = layout.match(/statusBarStyle\s*:\s*"([^"]+)"/);
if (!style || style[1] !== "black-translucent") fail('src/app/layout.tsx must keep appleWebApp.statusBarStyle "black-translucent".');
if (!/className="status-strip"/.test(layout)) fail("src/app/layout.tsx no longer renders the .status-strip band.");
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

// 5. The strip band covers exactly the status bar area and is dark in every
//    mode (the time on it is always white with black-translucent).
if (!/\.status-strip\s*\{[^}]*height:\s*env\(safe-area-inset-top\)[^}]*background:\s*var\(--status-strip\)/.test(css))
  fail("globals.css: .status-strip must be env(safe-area-inset-top) tall with background var(--status-strip).");
const stripOf = (selector) => {
  const esc = selector.replace(/[[\]"().*]/g, (c) => `\\${c}`);
  for (const m of css.matchAll(new RegExp(`(?:^|\\n)${esc}\\s*\\{([^}]*)\\}`, "g"))) {
    const v = m[1].match(/--status-strip:\s*(#[0-9a-fA-F]{6})/)?.[1];
    if (v) return v;
  }
};
const light = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const strips = { light: stripOf(":root"), dark: stripOf(':root[data-theme="dark"]') ?? stripOf(":root"), desert: stripOf(':root[data-theme="desert"]') ?? stripOf(":root") };
for (const [mode, c] of Object.entries(strips)) {
  if (!c) fail(`globals.css: no --status-strip for ${mode} mode.`);
  else if (light(c) > 0.2) fail(`--status-strip for ${mode} mode (${c}) is too light for the white status bar text.`);
}
if (strips.dark && strips.dark.toLowerCase() !== backgrounds.dark) fail(`dark mode strip ${strips.dark} should equal the dark background ${backgrounds.dark}.`);

if (problems.length) {
  console.error("Status bar check failed:\n- " + problems.join("\n- "));
  process.exit(1);
}
console.log(`Status bar check passed: strip ${JSON.stringify(strips)}.`);
