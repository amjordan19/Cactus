/**
 * The market data saved at build time: prices, company sizes and 52-week
 * highs and lows. It may only reach people with the full app, so it must
 * never be part of the JavaScript everyone can download. The server reads the
 * files; the browser gets them from a script tag in the app's own pages
 * (src/app/(app)/layout.tsx), which src/proxy.ts keeps closed.
 */
export type LiveQuote = { price: number; prevClose: number; open: number; high: number; low: number; t: number };
export type CompanyFacts = { high52?: number; low52?: number; divYield?: number };
export type MarketSnapshot = {
  quotes: Record<string, LiveQuote>;
  /** Company value in millions of dollars. */
  caps: Record<string, number>;
  facts: Record<string, CompanyFacts>;
};

declare global {
  interface Window {
    __cactusMarket?: MarketSnapshot;
  }
}

/* The bundler drops the first branch, and the files with it, from browser code. An import would keep them. */
/* eslint-disable @typescript-eslint/no-require-imports */
const loaded: MarketSnapshot | undefined =
  typeof window === "undefined"
    ? {
        quotes: (require("./live-quotes.json") as { quotes?: Record<string, LiveQuote> }).quotes ?? {},
        caps: require("./market-caps.json") as Record<string, number>,
        facts: require("./company-info.json") as Record<string, CompanyFacts>,
      }
    : window.__cactusMarket;
/* eslint-enable @typescript-eslint/no-require-imports */

/** False when the app was reached without loading one of its pages in full (from sign-in, say). */
export const marketLoaded = !!loaded;
export const market: MarketSnapshot = loaded ?? { quotes: {}, caps: {}, facts: {} };
