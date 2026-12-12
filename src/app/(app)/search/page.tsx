import Link from "next/link";
import { cn } from "@/lib/cn";
import { Island } from "@/components/islands/island";
import { SectionTitle } from "@/components/portfolio/sections";
import { SectorArt } from "@/components/search/sector-art";
import { catalog } from "@/lib/catalog";
import { listRows, lists, pricesAsOf, sectorChange, sectors } from "@/lib/market-board";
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
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-raised text-foreground">
                  <Icon className="size-[18px]" />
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
                className="group flex min-w-0 flex-col justify-between rounded-card border border-border bg-surface p-2.5 transition-colors hover:border-border-strong"
              >
                <SectorArt slug={s.slug} className="w-full transition-transform duration-300 group-hover:scale-[1.02]" />
                <p className="mt-3 px-1 text-[15px] leading-snug font-semibold">{s.name}</p>
                <div className="mt-2 flex px-1 pb-1 items-end justify-between gap-2">
                  <p className="text-xs whitespace-nowrap text-muted">{s.stocks.length} stocks</p>
                  <p className={cn("tabular text-sm font-semibold", up ? "text-gain" : "text-loss")}>
                    {up ? "+" : "−"}
                    {Math.abs(ch).toFixed(2)}%
                  </p>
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
