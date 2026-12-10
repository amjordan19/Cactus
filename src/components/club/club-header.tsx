import Link from "next/link";
import { ChevronLeft, MessageCircle, Settings } from "lucide-react";

/** Back to all clubs, plus a shortcut to this club's chat. */
export function ClubHeader({ slug }: { slug: string }) {
  return (
    <div className="mb-6 flex items-center justify-between gap-4">
      <Link
        href="/clubs"
        className="-ml-1 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-foreground"
      >
        <ChevronLeft className="size-4" />
        All clubs
      </Link>
      <div className="flex items-center gap-2">
        <Link
          href={`/clubs/${slug}/settings`}
          aria-label="Club settings"
          className="inline-flex items-center gap-1.5 rounded-full border border-border px-3.5 py-1.5 text-sm font-semibold hover:bg-surface-raised"
        >
          <Settings className="size-4" />
          <span className="hidden sm:inline">Settings</span>
        </Link>
        <Link
          href={`/messages/${slug}`}
          className="inline-flex items-center gap-1.5 rounded-full border border-border px-3.5 py-1.5 text-sm font-semibold hover:bg-surface-raised"
        >
          <MessageCircle className="size-4" />
          Open chat
        </Link>
      </div>
    </div>
  );
}
