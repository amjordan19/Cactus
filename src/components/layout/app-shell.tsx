import { Suspense } from "react";
import Link from "next/link";
import { Wordmark } from "@/components/brand/logo";
import { Badge } from "@/components/ui/badge";
import { SidebarNav, TabBar } from "./nav-links";

function PaperBadge() {
  return (
    <Badge tone="warning" dot>
      Paper trading
    </Badge>
  );
}

/**
 * The app frame: a fixed sidebar on desktop, a top bar and bottom tab bar on
 * phones. Page content scrolls inside a centered, max-width column.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh lg:pl-64">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-sidebar px-4 py-5 lg:flex">
        <Link href="/individual" className="mb-8 px-2" aria-label="Cactus home">
          <Wordmark />
        </Link>
        <Suspense>
          <SidebarNav />
        </Suspense>
        <div className="mt-auto space-y-3 px-2">
          <PaperBadge />
          <p className="text-xs leading-relaxed text-subtle">
            Simulated trades only. No real money moves.
          </p>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-border bg-background/90 px-6 backdrop-blur-md sm:px-8 lg:hidden">
        <Link href="/individual" aria-label="Cactus home">
          <Wordmark />
        </Link>
        <PaperBadge />
      </header>

      <main className="mx-auto w-full max-w-5xl px-6 pt-7 pb-28 sm:px-10 lg:px-14 lg:pt-12 lg:pb-16">
        {children}
      </main>

      <Suspense>
        <TabBar />
      </Suspense>
    </div>
  );
}
