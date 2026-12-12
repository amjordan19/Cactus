import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { Island } from "@/components/islands/island";
import { listRows, lists, pricesAsOf, sectorRows, sectors } from "@/lib/market-board";

export function generateStaticParams() {
  return [...sectors.map((s) => ({ sector: s.slug })), ...lists.map((l) => ({ sector: l.slug }))];
}

export async function generateMetadata({ params }: PageProps<"/search/[sector]">) {
  const { sector } = await params;
  return { title: sectors.find((s) => s.slug === sector)?.name ?? lists.find((l) => l.slug === sector)?.name ?? "Stocks" };
}

/** A sector's stocks, or a list like Top movers, with the sort menu at the top. */
export default async function SectorPage({ params }: PageProps<"/search/[sector]">) {
  const { sector } = await params;
  const s = sectors.find((x) => x.slug === sector);
  const list = lists.find((l) => l.slug === sector);
  if (!s && !list) notFound();
  const rows = s ? sectorRows(s) : listRows(list!.slug);
  const as = pricesAsOf ?? "Sample data";
  return (
    <div className="max-w-3xl">
      <Link href="/search" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-muted hover:text-foreground">
        <ChevronLeft className="size-4" /> Search
      </Link>
      <Island
        name="SectorStocks"
        props={{
          rows,
          title: s ? s.name : list!.name,
          initial: list ? list.sort : "movers",
          note: `${s ? `${rows.length} of the biggest names` : list!.blurb} · ${as}`,
        }}
      />
    </div>
  );
}
