import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { SectionTitle } from "@/components/portfolio/sections";
import { StockRows } from "@/components/search/stock-rows";
import { pricesAsOf, sectorRows, sectors } from "@/lib/market-board";

export function generateStaticParams() {
  return sectors.map((s) => ({ sector: s.slug }));
}

export async function generateMetadata({ params }: PageProps<"/search/[sector]">) {
  const { sector } = await params;
  return { title: sectors.find((s) => s.slug === sector)?.name ?? "Sector" };
}

/** One sector's stocks, biggest movers first. */
export default async function SectorPage({ params }: PageProps<"/search/[sector]">) {
  const { sector } = await params;
  const s = sectors.find((x) => x.slug === sector);
  if (!s) notFound();
  const rows = sectorRows(s).sort((a, b) => Math.abs(b.changePct) - Math.abs(a.changePct));
  return (
    <div className="max-w-3xl">
      <Link href="/search" className="mb-5 inline-flex items-center gap-1 text-sm font-semibold text-muted hover:text-foreground">
        <ChevronLeft className="size-4" /> Search
      </Link>
      <h1 className="mb-6 text-2xl font-semibold tracking-tight sm:text-3xl">{s.name}</h1>
      <SectionTitle aside={pricesAsOf ?? "Sample data"}>Stocks</SectionTitle>
      <StockRows rows={rows} />
    </div>
  );
}
