const path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const OUT = process.env.MOCKUP_OUT || path.join(ROOT, '.mockup');
const fs = require('fs');
const cap = JSON.parse(fs.readFileSync(path.join(OUT, 'captured.json'), 'utf8'));
const strip = (f) => fs.readFileSync(f, 'utf8').replace(/^import .*$/gm, '').replace(/^export /gm, '');
const liveJson = fs.readFileSync(path.join(ROOT, 'src/lib/live-quotes.json'), 'utf8');
const data = 'const liveQuotesData = ' + liveJson + ';\n' + strip(path.join(OUT, 'js/sample-market.js')) + '\n' + strip(path.join(OUT, 'js/chart-model.js')) + '\n' + strip(path.join(OUT, 'js/chart-gesture.js'));
const toHash = (h) => {
  if (h === '/' || h === '/individual') return '#individual';
  if (h === '/settings') return '#prefs';
  if (h === '/proposals/new') return '#proposal-new';
  if (h.startsWith('/stocks/')) return '#stock-' + h.slice(8);
  if (h.startsWith('/news/')) return '#news-' + h.slice(6);
  if (h.startsWith('/search/')) return '#sector-' + h.slice(8);
  if (h.startsWith('/settings/')) return '#prefs-' + h.slice(10);
  if (h.startsWith('/messages/')) return '#msg-' + h.slice(10);
  if (/^\/clubs\/[^/]+\/propose$/.test(h)) return '#propose-' + h.slice(7, -8);
  if (/^\/clubs\/[^/]+\/settings$/.test(h)) return '#clubset-' + h.slice(7, -9);
  if (h.startsWith('/clubs/')) return '#club-' + h.slice(7);
  return '#' + h.slice(1);
};
const pages = {};
for (const [k, v] of Object.entries(cap.pages)) {
  pages[k] = { title: v.title, body: v.body.replace(/href="(\/[^"]*)"/g, (_, h) => `href="${toHash(h)}"`) };
}
const html = `<!DOCTYPE html>
<html lang="en" class="${cap.htmlClass}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Cactus app mockup</title>
<meta name="claude:search" content="Clickable mockup of Cactus, an investment club app for paper trading with friends. Browse your portfolio, clubs, proposals and votes, a stocks-only social feed, chats and news stories, with a scrubbable price chart. Light interface with navy, green and red accents, like a stock trading app.">
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="275 125 450 750"><rect x="275" y="401" width="124" height="310" rx="37" fill="#FF4B4B"/><rect x="438" y="125" width="124" height="750" rx="37" fill="#61E863"/><rect x="601" y="275" width="124" height="311" rx="37" fill="#FF4B4B"/></svg>')}">
<style>${cap.css}</style>
</head>
<body class="font-sans"><div id="app"></div>
<script>
/* Fresh start: bump FRESH to wipe every device's saved Cactus data once (Andrew asked for a clean slate, Dec 11). */
window.__cactusMockup = true;
(function () { var FRESH = "2026-12-11b"; try { if (localStorage.getItem("cactus.fresh") !== FRESH) {
  Object.keys(localStorage).forEach(function (k) { if (k.indexOf("cactus.") === 0) localStorage.removeItem(k); });
  Object.keys(sessionStorage).forEach(function (k) { if (k.indexOf("cactus.") === 0) sessionStorage.removeItem(k); });
  localStorage.setItem("cactus.fresh", FRESH); } } catch (e) {} })();
</script>
<script>${fs.readFileSync(path.join(OUT, 'islands.js'),'utf8').replace(/<\/script/gi,'<\\/script')}</script>
<script>
{
${data}
const PAGES = ${JSON.stringify(pages)};
function mountChart(sec) {
  const $ = (k) => sec.querySelector('[data-c="' + k + '"]');
  const plot = $("plot"), tabs = sec.querySelectorAll('[data-c="tab"]');
  const tip = $("tip"), chip = $("chip"), arrow = $("arrow"), cursor = $("cursor"), dot = $("dot"), base = $("baseline");
  const stops = sec.querySelectorAll("stop");
  const offCls = ["text-muted", "hover:bg-surface-hover", "hover:text-foreground"], allOn = ["bg-gain", "bg-loss", "text-white", "dark:text-black"];
  let tf = "1D", m, hover = null; const positions = JSON.parse(sec.dataset.positions || "[]"), account = sec.dataset.account ? JSON.parse(sec.dataset.account) : undefined;
  function paint() {
    const r = readout(m, hover);
    $("price").textContent = r.price; $("change").textContent = r.change; $("pct").textContent = r.pct; $("label").textContent = r.label;
    chip.classList.remove("bg-gain/10", "text-gain", "bg-loss/10", "text-loss");
    chip.classList.add(...(r.up ? ["bg-gain/10", "text-gain"] : ["bg-loss/10", "text-loss"]));
    arrow.classList.toggle("rotate-180", !r.up);
    cursor.classList.toggle("hidden", hover === null); dot.classList.toggle("hidden", hover === null); tip.classList.toggle("hidden", hover === null);
    tip.textContent = r.time; tip.style.left = Math.min(92, Math.max(8, r.xPct)) + "%";
    cursor.style.left = dot.style.left = r.xPct + "%"; dot.style.top = r.yPct + "%";
  }
  function draw() {
    m = buildChart(tf, positions, account);
    $("line").setAttribute("d", m.line); $("line").setAttribute("stroke", m.stroke); $("area").setAttribute("d", m.area);
    stops.forEach((st) => st.setAttribute("stop-color", m.fill));
    dot.style.background = m.stroke;
    base.setAttribute("visibility", m.baselineY === null ? "hidden" : "visible");
    if (m.baselineY !== null) { base.setAttribute("y1", m.baselineY); base.setAttribute("y2", m.baselineY); }
    tabs.forEach((t) => { const on = t.textContent === tf; t.setAttribute("aria-selected", on); t.classList.remove(...allOn, ...offCls); t.classList.add(...(on ? [m.up ? "bg-gain" : "bg-loss", "text-white", "dark:text-black"] : offCls)); });
    paint();
  }
  function move(e) { const b = plot.getBoundingClientRect(); const f = Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)); hover = Math.round(f * (m.series.length - 1)); paint(); }
  attachScrub(plot, { scrub: (x) => move({ clientX: x }), end: () => { if (hover !== null) { hover = null; paint(); } } });
  tabs.forEach((t) => t.addEventListener("click", () => { tf = t.textContent; hover = null; draw(); }));
  draw();
}
const SKEY = "cactus.settings.v1";
function loadS() { try { return JSON.parse(localStorage.getItem(SKEY) || "{}"); } catch (e) { return {}; } }
function saveS(v) { try { localStorage.setItem(SKEY, JSON.stringify(v)); } catch (e) {} }
function applyVisual(v) { const r = document.documentElement; r.dataset.theme = ["dark", "desert"].includes(v["me.mode"]) ? v["me.mode"] : "light"; r.dataset.colorblind = v["me.colorblind"] === "on" ? "on" : "off"; }
function mountVote(el) {
  const base = { yes: +el.dataset.yes, no: +el.dataset.no }, total = +el.dataset.total, needed = +el.dataset.needed;
  let mine = null;
  const q = (k) => el.querySelector('[data-v="' + k + '"]');
  function paint() {
    const yes = base.yes + (mine === "yes" ? 1 : 0), no = base.no + (mine === "no" ? 1 : 0);
    q("bar-yes").style.width = (yes / total * 100) + "%"; q("bar-no").style.width = (no / total * 100) + "%";
    q("tally").textContent = yes + " yes · " + no + " no · " + (total - yes - no) + " to vote · " + needed + " needed";
    const passed = yes >= needed, st = q("status");
    st.textContent = passed ? "Enough yes votes to pass" : mine ? "You voted " + mine + ". Tap again to undo." : "Sample vote, not saved";
    st.className = "mt-2 text-xs " + (passed ? "font-semibold text-gain" : "text-subtle");
    el.querySelectorAll("[data-vote-choice]").forEach((b) => b.setAttribute("aria-pressed", String(mine === b.dataset.voteChoice)));
  }
  el.querySelectorAll("[data-vote-choice]").forEach((b) => b.addEventListener("click", () => { mine = mine === b.dataset.voteChoice ? null : b.dataset.voteChoice; paint(); }));
}
function mountSettings(root) {
  let v = loadS();
  const val = (id) => { const sel = root.querySelector('[data-setting="' + id + '"]'); return v[id] ?? (sel ? sel.dataset.default : ""); };
  function sync() {
    root.querySelectorAll("[data-setting]").forEach((sel) => { sel.value = val(sel.dataset.setting); });
    root.querySelectorAll("[data-show-if]").forEach((row) => {
      const c = JSON.parse(row.dataset.showIf), x = val(c.id);
      row.classList.toggle("hidden", c.in ? !c.in.includes(x) : c.notIn ? c.notIn.includes(x) : false);
    });
    root.querySelectorAll("[data-custom-for]").forEach((w) => {
      const id = w.dataset.customFor; w.classList.toggle("hidden", val(id) !== w.dataset.customChoice);
      const [h, m] = (v[id + ".custom"] || "1:00").split(":");
      w.querySelector('[data-custom-part="h"]').value = h; w.querySelector('[data-custom-part="m"]').value = m;
    });
    root.querySelectorAll("[data-app-for]").forEach((n) => n.classList.toggle("hidden", !JSON.parse(n.dataset.appValues).includes(val(n.dataset.appFor))));
  }
  root.querySelectorAll("[data-setting]").forEach((sel) => sel.addEventListener("change", () => { v = { ...loadS(), [sel.dataset.setting]: sel.value }; saveS(v); applyVisual(v); sync(); }));
  root.querySelectorAll("[data-custom-for]").forEach((w) => {
    const id = w.dataset.customFor, hi = w.querySelector('[data-custom-part="h"]'), mi = w.querySelector('[data-custom-part="m"]');
    const upd = () => { const max = Number(hi.max) || 24; const h = Math.min(max, Math.max(0, Number(hi.value) || 0)); const m = h >= max ? 0 : Math.min(59, Math.max(0, Number(mi.value) || 0)); v = { ...loadS(), [id + ".custom"]: h + ":" + String(m).padStart(2, "0") }; saveS(v); sync(); };
    hi.addEventListener("change", upd); mi.addEventListener("change", upd);
  });
  sync();
}
applyVisual(loadS());
// A news story that wasn't captured as a page: rebuild it from the story data
// carried by a Share button that links to it, inside a captured story's layout.
function newsPage(key) {
  if (!key.startsWith("news-")) return null;
  const id = decodeURIComponent(key.slice(5));
  const tpl = Object.keys(PAGES).find((k) => k.startsWith("news-"));
  if (!tpl) return null;
  let story = null;
  const box = document.createElement("div");
  for (const pg of Object.values(PAGES)) {
    if (!pg.body.includes(id)) continue;
    box.innerHTML = pg.body;
    for (const el of box.querySelectorAll('[data-island="ShareNews"]')) {
      const p = JSON.parse(el.dataset.props || "{}");
      if (p.item && p.item.id === id) { story = p.item; break; }
    }
    if (story) break;
  }
  if (!story) return null;
  box.innerHTML = PAGES[tpl].body;
  const isl = box.querySelector('[data-island="NewsArticle"]');
  if (!isl) return null;
  isl.dataset.props = JSON.stringify({ id, story });
  isl.innerHTML = "";
  [...isl.parentElement.children].forEach((c) => { if (c !== isl) c.remove(); });
  return (PAGES[key] = { title: story.headline, body: box.innerHTML });
}
// A club started or joined in the browser: its pages come from the __local templates.
function localClubPage(key) {
  if (key.startsWith("social/post/") && PAGES["social/post/__local"]) {
    const t = PAGES["social/post/__local"];
    const id = key.slice(12).replace(/[^a-zA-Z0-9_-]/g, "");
    return { title: t.title, body: t.body.split("__local").join(id) };
  }
  if (key.startsWith("social/stock/") && PAGES["social/stock/__local"]) {
    const t = PAGES["social/stock/__local"];
    const sym = key.slice(13).toUpperCase().replace(/[^A-Z]/g, "");
    return { title: t.title.split("__local").join(sym), body: t.body.split("__local").join(sym) };
  }
  const m = key.match(/^(club|propose|clubset)-(.+)$/);
  const tpl = m && PAGES[m[1] + "-__local"];
  if (!tpl) return null;
  const slug = m[2].replace(/[^a-z0-9-]/g, "");
  return { title: tpl.title, body: tpl.body.split("__local").join(slug) };
}
function route() {
  const key = location.hash.slice(1) || "welcome";
  const pg = PAGES[key] || newsPage(key) || localClubPage(key) || PAGES.individual;
  document.getElementById("app").innerHTML = pg.body;
  document.title = pg.title;
  // Charts inside islands are drawn by React; the rest are mounted here.
  const sec = [...document.querySelectorAll('[data-chart]')].find((el) => !el.closest('[data-island]'));
  if (sec) mountChart(sec);
  window.mountIslands(document.getElementById('app'));
  window.scrollTo(0, 0);
}
window.addEventListener("hashchange", route);
route();
}
</script>
</body>
</html>`;
fs.writeFileSync(path.join(OUT, 'index.html'), html);
console.log(html.length);
