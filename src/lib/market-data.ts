/**
 * Where the app gets market data. Everything goes through this file, so
 * changing provider (Finnhub today, likely Tiingo later) means pointing these
 * exports at a new module with the same functions. Server only: the provider
 * key never reaches the browser.
 */
export {
  liveQuote,
  liveQuotesFor,
  liveProfile,
  liveMetrics,
  liveSearch,
  listed,
  liveMarketNews,
  liveCompanyNews,
  liveNewsFor,
  updatedLabel,
  type Quote,
  type Profile,
  type Metrics,
  type SearchHit,
  type LiveNews,
} from "./finnhub";
