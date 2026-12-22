const path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const OUT = process.env.MOCKUP_OUT || path.join(ROOT, '.mockup');
const { chromium } = require('playwright');
const fs = require('fs');
// Keep in step with the slugs in src/lib/settings-sections.ts.
const sections = ['notifications','display','profile','security'];
const routes = { individual: '/individual', clubs: '/clubs', proposals: '/proposals', social: '/social', notifications: '/notifications', prefs: '/settings' };
for (const s of sections) routes['prefs-' + s] = '/settings/' + s;
for (const c of ['thursday-night-money','second-opinion','slow-and-steady']) { routes['club-' + c] = '/clubs/' + c; routes['propose-' + c] = '/clubs/' + c + '/propose'; routes['clubset-' + c] = '/clubs/' + c + '/settings'; }
routes.messages = '/messages';
routes.welcome = '/welcome';
routes['club-new'] = '/clubs/new';
routes['social/new'] = '/social/new';
for (const h of ['you', ...new Set([...fs.readFileSync(path.join(ROOT, 'src/lib/sample-feed.ts'), 'utf8').matchAll(/handle: "([a-z]+)"/g)].map((m) => m[1]))]) routes['people/' + h] = '/people/' + h;
routes['club-join'] = '/clubs/join';
// Templates for clubs started or joined in the browser (see assemble.js).
routes['club-__local'] = '/clubs/__local';
for (const m of fs.readFileSync(path.join(ROOT, 'src/lib/sample-feed.ts'), 'utf8').matchAll(/^    id: "([^"]+)"/gm)) routes['social/post/' + m[1]] = '/social/post/' + m[1];
routes['social/post/__local'] = '/social/post/__local';
// Each stock's Social page: tickers the sample posts tag, plus a template for any other ticker.
for (const m of new Set([...fs.readFileSync(path.join(ROOT, 'src/lib/sample-feed.ts'), 'utf8').matchAll(/\$([A-Z]{1,5})\b|symbol: "([A-Z]{1,5})"|stock: "([A-Z]{1,5})"/g)].map((x) => x[1] || x[2] || x[3]))) routes['social/stock/' + m] = '/social/stock/' + m;
routes['social/stock/__local'] = '/social/stock/__local';
routes['propose-__local'] = '/clubs/__local/propose';
routes['clubset-__local'] = '/clubs/__local/settings';
routes.login = '/login';
routes.redeem = '/redeem';
routes['proposal-new'] = '/proposals/new';
const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/lib/catalog.json'), 'utf8'));
routes.search = '/search';
for (const sec of catalog.sectors) routes['sector-' + sec.slug] = '/search/' + sec.slug;
for (const l of ['top-movers', 'popular', 'largest', 'dividends', 'highs', 'under-50']) routes['sector-' + l] = '/search/' + l;
const stockList = [...new Set(['SPY','QQQ','VTI','AAPL','MSFT','NVDA', ...catalog.sectors.flatMap((x) => x.stocks.map((st) => st[0]))])];
for (const s of stockList) routes['stock-' + s] = '/stocks/' + s;
for (const id of ['thursday-night-money','danio','second-opinion','waltj52','slow-and-steady', 'new']) routes['msg-' + id] = '/messages/' + id;
for (const h of new Set([...fs.readFileSync(path.join(ROOT, 'src/lib/sample-feed.ts'), 'utf8').matchAll(/handle: "([a-z]+)"/g)].map((m) => m[1]))) routes['msg-' + h] = '/messages/' + h;
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const out = { pages: {}, css: '' };
  const grab = async (k, r) => {
    await p.goto('http://localhost:3100' + r, { waitUntil: 'networkidle' });
    out.pages[k] = { title: await p.title(), body: await p.evaluate(() => {
      const c = document.body.cloneNode(true);
      c.querySelectorAll('script, next-route-announcer, [hidden]').forEach(n => n.remove());
      return c.innerHTML;
    }) };
  };
  for (const [k, r] of Object.entries(routes)) await grab(k, r);
  // News stories linked from the main pages get their own page too. Stories
  // only linked from the many catalog stock pages are built in the browser
  // from the story data on the link (assemble.js), to keep the file small.
  const stories = new Set();
  const sampleStocks = new Set(['SPY','QQQ','VTI','AAPL','MSFT','NVDA'].map((s) => 'stock-' + s));
  for (let pass = 0; pass < 2; pass++) {
    for (const [k, v] of Object.entries(out.pages)) {
      if (k.startsWith('stock-') && !sampleStocks.has(k)) continue;
      for (const m of v.body.matchAll(/href="\/news\/([^"]+)"/g)) stories.add(m[1]);
    }
    for (const id of stories) if (!out.pages['news-' + id]) await grab('news-' + id, '/news/' + id);
  }
  // CSS + fonts
  const hrefs = await p.evaluate(() => [...document.querySelectorAll('link[rel=stylesheet]')].map(l => l.href));
  let css = '';
  for (const h of hrefs) css += await (await p.request.get(h)).text();
  const urls = [...new Set([...css.matchAll(/url\(([^)]+)\)/g)].map(m => m[1].replace(/["']/g, '')))];
  for (const u of urls) {
    const abs = new URL(u, hrefs[0]).href;
    const buf = await (await p.request.get(abs)).body();
    css = css.split(u).join('data:font/woff2;base64,' + buf.toString('base64'));
  }
  out.css = css;
  out.htmlClass = await p.evaluate(() => document.documentElement.className);
  fs.writeFileSync(path.join(OUT, 'captured.json'), JSON.stringify(out));
  console.log(Object.keys(out.pages).length, 'pages', css.length, 'css bytes', urls.length, 'fonts');
  await b.close();
})();
