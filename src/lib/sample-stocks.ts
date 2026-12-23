import { getSymbolSeries, inSnapshot, instruments, registerQuote } from "./sample-market";
import { findInCatalog } from "./catalog";
import { clubs } from "./sample-portfolio";
import { individualHoldings } from "./holdings";
import { feed } from "./sample-feed";

type Profile = {
  kind: "ETF" | "Stock";
  about: string;
  sector: string;
  marketCap: number;
  avgVolume: number;
  pe?: number;
  divYield: number;
  expenseRatio?: number;
  beta: number;
  holdings?: number;
};

/** Static sample facts per stock (rounded, illustrative, not live). */
const profiles: Record<string, Profile> = {
  SPY: {
    kind: "ETF",
    sector: "Large-cap US stocks",
    about: "Tracks the S&P 500, the 500 largest US companies. The most traded ETF in the world and a common core holding.",
    marketCap: 690e9,
    avgVolume: 62e6,
    pe: 27.4,
    divYield: 1.15,
    expenseRatio: 0.0945,
    beta: 1,
    holdings: 503,
  },
  QQQ: {
    kind: "ETF",
    sector: "Large-cap growth, tech heavy",
    about: "Tracks the Nasdaq-100, the 100 largest non-financial companies on the Nasdaq. Heavy in technology.",
    marketCap: 380e9,
    avgVolume: 41e6,
    pe: 34.8,
    divYield: 0.52,
    expenseRatio: 0.2,
    beta: 1.18,
    holdings: 101,
  },
  VTI: {
    kind: "ETF",
    sector: "Total US stock market",
    about: "Holds nearly every US public company, large and small, in one fund. Very low cost.",
    marketCap: 520e9,
    avgVolume: 3.6e6,
    pe: 26.1,
    divYield: 1.2,
    expenseRatio: 0.03,
    beta: 1.02,
    holdings: 3560,
  },
  AAPL: {
    kind: "Stock",
    sector: "Technology · Consumer electronics",
    about: "Makes the iPhone, Mac, iPad and Apple Watch, and runs services like the App Store, iCloud and Apple Music.",
    marketCap: 4.17e12,
    avgVolume: 48e6,
    pe: 36.2,
    divYield: 0.38,
    beta: 1.2,
  },
  MSFT: {
    kind: "Stock",
    sector: "Technology · Software and cloud",
    about: "Makes Windows and Office, and runs the Azure cloud platform, LinkedIn and Xbox.",
    marketCap: 3.81e12,
    avgVolume: 21e6,
    pe: 37.5,
    divYield: 0.66,
    beta: 0.95,
  },
  NVDA: {
    kind: "Stock",
    sector: "Technology · Semiconductors",
    about: "Designs the graphics chips and AI accelerators used in gaming, data centers and self-driving systems.",
    marketCap: 4.53e12,
    avgVolume: 190e6,
    pe: 52.3,
    divYield: 0.02,
    beta: 1.7,
  },
};

export const stockSymbols = Object.keys(profiles);

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 });
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

/** Facts fetched for a ticker the app has no profile for. */
export type ExtraProfile = { name?: string; industry?: string; marketCap?: number; exchange?: string; fund?: boolean };

/**
 * Everything a stock page shows. The six sample stocks have full profiles;
 * any other ticker gets prices and whatever facts are known about it.
 */
export function getStock(symbol: string, extra?: ExtraProfile | null, quote?: { price: number; prevClose: number; open: number; high: number; low: number; at: number }) {
  const prof = profiles[symbol];
  const cat = findInCatalog(symbol);
  if (!prof && !cat && !extra && !inSnapshot(symbol)) return undefined;
  if (quote && !inSnapshot(symbol)) registerQuote(symbol, { ...quote, t: quote.at });
  const vals = getSymbolSeries(symbol, "1D").map((p) => p.v);
  const yVals = getSymbolSeries(symbol, "1Y").map((p) => p.v);
  const price = vals[vals.length - 1];
  const kind: "ETF" | "Stock" = prof?.kind ?? (cat?.sectorSlug === "funds" || extra?.fund ? "ETF" : "Stock");
  const etf = kind === "ETF";
  const name = prof ? instruments[symbol].name : (cat?.name ?? extra?.name ?? symbol);
  const sector = prof?.sector ?? cat?.sector ?? extra?.industry ?? "";

  const stats: [string, string][] = [
    ["Open", usd.format(vals[0])],
    ["Today's high", usd.format(Math.max(...vals))],
    ["Today's low", usd.format(Math.min(...vals))],
    ["Previous close", usd.format(vals[0])],
  ];
  if (prof) {
    stats.push(
      ["52-week high", usd.format(Math.max(...yVals, price))],
      ["52-week low", usd.format(Math.min(...yVals, price))],
      ["Volume", compact.format(prof.avgVolume * 0.87)],
      ["Avg. volume", compact.format(prof.avgVolume)],
      [etf ? "Net assets" : "Market cap", "$" + compact.format(prof.marketCap)],
      ["P/E ratio", prof.pe ? prof.pe.toFixed(1) : "—"],
      ["Dividend yield", `${prof.divYield.toFixed(2)}%`],
    );
    if (etf) {
      stats.push(["Expense ratio", `${prof.expenseRatio}%`]);
      stats.push(["Holdings", (prof.holdings ?? 0).toLocaleString("en-US")]);
    } else {
      stats.push(["Beta", prof.beta.toFixed(2)]);
    }
  } else {
    if (extra?.marketCap) stats.push(["Market cap", "$" + compact.format(extra.marketCap)]);
    if (extra?.exchange) stats.push(["Exchange", extra.exchange.replace(/ .*$/, "")]);
  }

  const positions = [
    ...individualHoldings
      .filter((h) => h.symbol === symbol)
      .map((h) => ({ where: "Individual", href: "/individual", shares: h.shares, value: h.shares * price })),
    ...clubs.flatMap((c) =>
      c.holdings
        .filter((h) => h.symbol === symbol)
        .map((h) => ({ where: c.name, href: `/clubs/${c.slug}`, shares: h.shares, value: h.shares * price })),
    ),
  ];

  const posts = feed.filter((p) => p.text.includes(`$${symbol}`) || p.trade?.symbol === symbol);

  return { symbol, name, price, kind, sector, about: prof?.about, stats, positions, posts, sample: !!prof };
}
