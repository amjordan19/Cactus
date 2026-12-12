import { catalog } from "./catalog";

/**
 * Which stocks a news story is about, from what it actually names: tickers
 * written as $AAPL, (AAPL) or NASDAQ: AAPL, a ticker on its own (3+ letters,
 * not a common word), or a company name from the catalog. A story that names
 * none gets no tag ("Market"). Finnhub's own "related" field is not used: it
 * often lists stocks the story never mentions.
 */

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Names that are also everyday words: only these exact forms count. */
const exact: Record<string, string[]> = {
  TGT: ["Target Corp", "Target's", "Target’s"],
  V: ["Visa Inc", "Visa's", "Visa’s"],
  SNAP: ["Snap Inc", "Snapchat"],
  DOW: ["Dow Inc"],
  WMB: ["Williams Cos", "Williams Companies"],
  VRTX: ["Vertex Pharmaceuticals"],
  SO: ["Southern Company", "Southern Co"],
  BKNG: ["Booking Holdings", "Booking.com"],
  DAL: ["Delta Air Lines", "Delta Air"],
  O: ["Realty Income"],
  C: ["Citigroup", "Citi"],
  D: ["Dominion Energy"],
  GE: ["GE Aerospace", "General Electric"],
  T: ["AT&T"],
  MA: ["Mastercard"],
  META: ["Meta Platforms", "Meta", "Facebook", "Instagram", "WhatsApp"],
  F: ["Ford"],
  PM: ["Philip Morris"],
  CL: ["Colgate-Palmolive", "Colgate"],
  NOW: ["ServiceNow"],
  LOW: ["Lowe's", "Lowe’s"],
  MCD: ["McDonald's", "McDonald’s"],
};

/** Other names people use for the same company. */
const aliases: Record<string, string[]> = {
  GOOGL: ["Google", "YouTube"],
  AMZN: ["AWS"],
  DIS: ["Disney"],
  JPM: ["JPMorgan", "J.P. Morgan"],
  BAC: ["BofA"],
  GS: ["Goldman"],
  LLY: ["Lilly"],
  XOM: ["Exxon", "ExxonMobil"],
  PG: ["P&G"],
  JNJ: ["J&J"],
  AXP: ["Amex"],
  PEP: ["Pepsi"],
  KO: ["Coke"],
  TMUS: ["T-Mobile"],
  TTWO: ["Take-Two"],
  LMT: ["Lockheed"],
  FCX: ["Freeport"],
  NEE: ["NextEra"],
  MRK: ["Merck"],
  SCHW: ["Schwab"],
  CMG: ["Chipotle"],
  HSY: ["Hershey's"],
};

/** Index news, tagged with the fund that tracks it, after any company. */
const indexes: [string, RegExp][] = [
  ["SPY", /\bS&P 500\b|\bS&P\b(?! Global)/],
  ["QQQ", /\bNasdaq(?: 100| Composite)?\b(?!:)/],
  ["DIA", /\bDow Jones\b|\bthe Dow\b|\bDow (?:rises|falls|climbs|drops|gains|slips|jumps|ends|closes)\b/i],
  ["IWM", /\bRussell 2000\b/],
];

/** Tickers that are also English words, so a bare one doesn't count. */
const wordTickers = new Set(["NOW", "LOW", "WELL", "CAT", "DIS", "SNAP", "PINS", "SPOT", "HOOD", "DOW", "COST", "MAR", "ALL"]);

const suffix = /,?\s+(Inc\.?|Corp\.?|Corporation|Company|Companies|Co\.?|Holdings|Group|plc|Ltd\.?|US|Platforms|Technology|Interactive)$/i;
const isFund = (name: string) => /\b(ETF|Trust)\b/.test(name);

type Pattern = { symbol: string; re: RegExp };

const companyPatterns: Pattern[] = catalog
  .filter((c) => !isFund(c.name))
  .flatMap((c) => {
    const names = exact[c.symbol] ?? [c.name.replace(suffix, ""), c.name, ...(aliases[c.symbol] ?? [])];
    // Names match whole words; most are case-insensitive ("Nvidia"), the
    // everyday-word ones must match exactly.
    const flags = exact[c.symbol] ? "" : "i";
    return [...new Set(names)].map((n) => ({ symbol: c.symbol, re: new RegExp(`(?<![\\w&-])${esc(n)}(?![\\w&-])`, flags) }));
  });

const known = new Set(catalog.map((c) => c.symbol));

/** Where each catalog stock is first named in the text, or -1. */
function firstMentions(text: string) {
  const at = new Map<string, number>();
  const put = (symbol: string, i: number) => {
    if (i >= 0 && known.has(symbol) && (!at.has(symbol) || i < at.get(symbol)!)) at.set(symbol, i);
  };
  for (const m of text.matchAll(/\$([A-Z]{1,5})\b|\((?:(?:NASDAQ|NYSE|NYSEARCA|AMEX|Nasdaq|NYSE American)\s*:\s*)?([A-Z]{1,5})\)|\b(?:NASDAQ|NYSE|NYSEARCA)\s*:\s*([A-Z]{1,5})\b/g))
    put(m[1] ?? m[2] ?? m[3], m.index);
  for (const m of text.matchAll(/(?<![\w$&.-])([A-Z]{3,5})(?![\w&-])/g))
    if (!wordTickers.has(m[1])) put(m[1], m.index);
  for (const p of companyPatterns) {
    const m = p.re.exec(text);
    if (m) put(p.symbol, m.index);
  }
  return at;
}

/** Up to two stocks a story names, the headline's first, then the summary's. */
export function tagStory(headline: string, summary = ""): string[] {
  const order = (t: string) => [...firstMentions(t).entries()].sort((a, b) => a[1] - b[1]).map(([s]) => s);
  const tags = [...new Set([...order(headline), ...order(summary)])];
  if (tags.length < 2)
    for (const t of [headline, summary])
      for (const [sym, re] of indexes) if (re.test(t) && !tags.includes(sym)) tags.push(sym);
  return tags.slice(0, 2);
}

/** True when the story names this stock. */
export const names = (symbols: string[] | undefined, symbol: string) => !!symbols?.includes(symbol);
