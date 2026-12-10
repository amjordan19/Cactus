const path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const OUT = process.env.MOCKUP_OUT || path.join(ROOT, '.mockup');
const { chromium } = require('playwright');
const fs = require('fs');
const sections = ['trading','chat','visual','profile','security'];
const routes = { individual: '/individual', clubs: '/clubs', proposals: '/proposals', social: '/social', notifications: '/notifications', prefs: '/settings' };
for (const s of sections) routes['prefs-' + s] = '/settings/' + s;
for (const c of ['weekend-ledger','dorm-room-fund','sunday-brunch']) { routes['club-' + c] = '/clubs/' + c; routes['propose-' + c] = '/clubs/' + c + '/propose'; routes['clubset-' + c] = '/clubs/' + c + '/settings'; }
routes.messages = '/messages';
routes['proposal-new'] = '/proposals/new';
for (const s of ['SPY','QQQ','VTI','AAPL','MSFT','NVDA']) routes['stock-' + s] = '/stocks/' + s;
for (const id of ['weekend-ledger','maya','dorm-room-fund','omar','sunday-brunch']) routes['msg-' + id] = '/messages/' + id;
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const out = { pages: {}, css: '' };
  for (const [k, r] of Object.entries(routes)) {
    await p.goto('http://localhost:3100' + r, { waitUntil: 'networkidle' });
    out.pages[k] = { title: await p.title(), body: await p.evaluate(() => {
      const c = document.body.cloneNode(true);
      c.querySelectorAll('script, next-route-announcer, [hidden]').forEach(n => n.remove());
      return c.innerHTML;
    }) };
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
