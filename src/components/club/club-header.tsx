import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";

/** Back to all clubs, plus the Overview / Chat switch for one club. */
export function ClubHeader({ slug, active }: { slug: string; active: "overview" | "chat" }) {
  return (
    <div className="mb-6 flex items-center justify-between gap-4">
      <Link href="/clubs" className="-ml-1 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-foreground">
        <ChevronLeft className="size-4" />
        All clubs
      </Link>
      <SegmentedTabs
        label="Club overview or chat"
        active={active}
        tabs={[
          { key: "overview", label: "Overview", href: `/clubs/${slug}` },
          { key: "chat", label: "Chat", href: `/clubs/${slug}/chat` },
        ]}
      />
    </div>
  );
}
