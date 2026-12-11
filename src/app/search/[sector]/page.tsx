import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { SectionTitle } from "@/components/portfolio/sections";
import { Island } from "@/components/islands/island";
import { SectorArt } from "@/components/search/sector-art";
import { pricesAsOf, sectorRows, sectors } from "@/lib/market-board";

export function generateStaticParams() {
  return sectors.map((s) => ({ sector: s.slug }));
}

export async function generateMetadata({ params }: PageProps<"/search/[sector]">) {
  const { sector } = await params;
  return { title: sectors.find((s) => s.slug === sector)?.name ?? "Sector" };
}

/** One sector's stocks, sortable; biggest movers first. */
export default async function SectorPage({ params }: PageProps<"/search/[sector]">) {
  const { sector } = await params;
  const s = sectors.find((x) => x.slug === sector);
  if (!s) notFound();
  const rows = sectorRows(s);
  return (
    <div className="max-w-3xl">
      <Link href="/search" className="mb-5 inline-flex items-center gap-1 text-sm font-semibold text-muted hover:text-foreground">
        <ChevronLeft className="size-4" /> Search
      </Link>
      <div className="mb-6 flex items-center gap-4">
        <SectorArt slug={s.slug} className="w-28 shrink-0 sm:w-36" />
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{s.name}</h1>
          <p className="mt-1 text-sm text-muted">{rows.length} of the biggest names</p>
        </div>
      </div>
      <SectionTitle aside={pricesAsOf ?? "Sample data"}>Stocks</SectionTitle>
      <Island name="SectorStocks" props={{ rows }} />
    </div>
  );
}
