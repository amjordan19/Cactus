import data from "./catalog.json";

/** Stocks the app knows by sector, for Search. Prices come from the live snapshot. */
export type Sector = { slug: string; name: string; stocks: { symbol: string; name: string }[] };

export const sectors: Sector[] = data.sectors.map((s) => ({
  slug: s.slug,
  name: s.name,
  stocks: s.stocks.map(([symbol, name]) => ({ symbol, name })),
}));

export const catalog = sectors.flatMap((s) => s.stocks.map((st) => ({ ...st, sector: s.name, sectorSlug: s.slug })));
export const catalogSymbols = [...new Set(catalog.map((c) => c.symbol))];
export const findInCatalog = (symbol: string) => catalog.find((c) => c.symbol === symbol);
