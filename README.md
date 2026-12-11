# Cactus

Money doesn't grow on trees, it grows on Cactus. Cactus is a platform for investment clubs: join a club with friends, propose trades, and vote on them as a group. Trading is simulated (paper trading) for now.

## Stack

- [Next.js 16](https://nextjs.org) (App Router, Cache Components) + TypeScript
- [Tailwind CSS 4](https://tailwindcss.com)
- [lucide-react](https://lucide.dev) icons

## Getting started

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # production build
npm run lint
```

### Live news and prices (optional)

News and quotes come from [Finnhub](https://finnhub.io). Copy `.env.example`
to `.env.local` and set `FINNHUB_API_KEY`. The key is read on the server only
and never sent to the browser. Without a key, or if a request fails, the app
uses sample data. `npm run dev` and `npm run build` first save a snapshot of
real prices (`npm run quotes`, written to `src/lib/live-quotes.json`); charts,
holdings, clubs and totals end at those real prices. Free Finnhub keys don't
include price history, so the shape of past moves on the charts is approximate.

### Single-file mockup

`bash scripts/mockup/build.sh` builds the app and turns it into one HTML file
at `.mockup/index.html` (a hash-routed copy of every screen, with the
interactive parts bundled in). With `FINNHUB_API_KEY` set it bakes in a
snapshot of live news and prices; the script refuses to keep a file that
contains the key.

## Project layout

```
src/
  app/                    routes (clubs, proposals, portfolio, activity, settings)
    settings/[section]/   one route per settings section
    styleguide/           design system reference (not in the nav)
  components/
    brand/                logo mark, tile and wordmark
    layout/               app shell: desktop sidebar, mobile top bar and tab bar
    settings/             settings navigation and row/group building blocks
    ui/                   buttons, badges, cards, stats, empty states
  lib/
    navigation.ts         primary nav items
    settings-sections.ts  settings registry (add a section here)
public/
  logo.svg, logo-mark.svg
```

## Design system

Tokens live in `src/app/globals.css`. Brand colors are sampled from the logo: navy `#11113A`, green `#61E863` (gains, primary actions), red `#FF4B4B` (losses). Components use semantic utilities such as `bg-surface`, `text-muted`, `text-gain` and `text-loss`, so a light theme only needs to override the variables in `:root`.

Visit `/styleguide` to see the tokens and components together.

## Settings

Settings are driven by `src/lib/settings-sections.ts`. Each entry becomes a route at `/settings/<slug>` and a link in the settings navigation, grouped under a heading. On phones the section list is its own screen; on desktop it sits beside the open section.
