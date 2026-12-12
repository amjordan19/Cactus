import Link from "next/link";
import { Search } from "lucide-react";

/** Magnifier at the top of the app: opens Search. */
export function SearchButton() {
  return (
    <Link
      href="/search"
      aria-label="Search stocks"
      className="flex size-10 items-center justify-center rounded-full text-foreground transition-colors hover:bg-surface-raised"
    >
      <Search className="size-[22px]" />
    </Link>
  );
}
