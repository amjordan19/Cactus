import Link from "next/link";
import { cn } from "@/lib/cn";
import { Island } from "@/components/islands/island";
import { SectionTitle } from "@/components/portfolio/sections";
import { SectorIcon } from "@/components/search/sector-icon";
import { StockLogo } from "@/components/stocks/stock-logo";
import { catalog } from "@/lib/catalog";
import { listRows, lists, pricesAsOf, sectorChange, sectorLeaders, sectors } from "@/lib/market-board";
import { Building2, Flame, HandCoins, Mountain, Tag, Zap } from "lucide-react";

export const metadata = { title: "Search" };

/** Look up any stock, or browse by sector. */
export default function SearchPage() {
  const known = [...new Map(catalog.map((c) => [c.symbol, { symbol: c.symbol, name: c.name, sector: c.sector }])).values()];
  return (
    <div className="max-w-3xl">
      <h1 className="mb-5 text-2xl font-semibold tracking-tight sm:text-3xl">Search</h1>
      <Island name="StockSearch" props={{ known }} />
      <section className="mt-10">
        <SectionTitle aside={pricesAsOf ?? "Sample data"}>Lists</SectionTitle>
        <div className="grid grid-cols-2 gap-3">
          {lists.map((l) => {
            const rows = listRows(l.slug);
            const top = rows[0];
            const Icon = { "top-movers": Zap, popular: Flame, largest: Building2, dividends: HandCoins, highs: Mountain, "under-50": Tag }[l.slug];
            const up = (top?.changePct ?? 0) >= 0;
            return (
              <Link
                key={l.slug}
                href={`/search/${l.slug}`}
                className="flex min-w-0 items-center gap-2.5 rounded-card border border-border bg-surface p-3 transition-colors hover:border-border-strong"
              >
                <span className="icon-chip size-9 rounded-xl">
                  <Icon className="size-[18px]" strokeWidth={1.75} />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm leading-tight font-semibold">{l.name}</span>
                  <span className="mt-0.5 block truncate text-xs text-muted">
                    {!top ? (
                      "None right now"
                    ) : l.slug === "top-movers" ? (
                      <>
                        {top.symbol}{" "}
                        <span className={up ? "text-gain" : "text-loss"}>
                          {up ? "+" : "−"}
                          {Math.abs(top.changePct).toFixed(2)}%
                        </span>
                      </>
                    ) : l.slug === "largest" ? (
                      `${top.symbol} leads`
                    ) : (
                      `${rows.length} stocks`
                    )}
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </section>
      <section className="mt-10">
        <SectionTitle>Sectors</SectionTitle>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {sectors.map((s) => {
            const ch = sectorChange(s);
            const up = ch >= 0;
            return (
              <Link
                key={s.slug}
                href={`/search/${s.slug}`}
                className="flex min-w-0 flex-col gap-2.5 rounded-card border border-border bg-surface p-3 transition-colors hover:border-border-strong"
              >
                <div className="flex items-start justify-between gap-2">
                  <SectorIcon slug={s.slug} />
                  <p className={cn("tabular text-sm font-semibold", up ? "text-gain" : "text-loss")}>
                    {up ? "+" : "−"}
                    {Math.abs(ch).toFixed(2)}%
                  </p>
                </div>
                <p className="text-[15px] leading-snug font-semibold">{s.name}</p>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex">
                    {sectorLeaders(s).map((sym) => (
                      <StockLogo key={sym} symbol={sym} className="-ml-1.5 size-6! text-[7px] ring-2 ring-surface first:ml-0" />
                    ))}
                  </span>
                  <p className="text-xs whitespace-nowrap text-muted">{s.stocks.length} stocks</p>
                </div>
              </Link>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-subtle">Average move today of the stocks in each sector.</p>
      </section>
    </div>
  );
}
