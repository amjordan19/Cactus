import { Suspense } from "react";
import Link from "next/link";
import { Wordmark } from "@/components/brand/logo";
import { Badge } from "@/components/ui/badge";
import { SidebarNav, TabBar } from "./nav-links";
import { MessagesButton } from "./messages-button";
import { SearchButton } from "./search-button";
import { FeedbackButton } from "@/components/feedback/feedback-button";
import { Island } from "@/components/islands/island";
import { newCount } from "@/lib/sample-notifications";
// Only server errors show it, and the mockup has no server, so it needn't be an island.
import { ServerNotice } from "./server-notice";
import { HolidayLights } from "@/components/seasonal/lights";
import { WaitingGate } from "@/components/waiting/gate";

function PaperBadge() {
  return (
    <Badge tone="warning" dot>
      <span className="whitespace-nowrap">Paper trading</span>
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
        <div className="mb-8 flex items-center justify-between pl-2">
          <Link href="/individual" aria-label="Cactus home">
            <Wordmark />
          </Link>
          <div className="flex items-center">
            <SearchButton />
            <Island name="NotificationsButton" props={{ count: newCount }} />
            <MessagesButton />
          </div>
        </div>
        <Suspense>
          <SidebarNav />
        </Suspense>
        <div className="mt-auto space-y-3 px-2">
          <FeedbackButton className="w-full" />
          <PaperBadge />
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-20 box-content flex h-14 items-center justify-between border-b border-border bg-background/90 px-6 pt-[env(safe-area-inset-top)] backdrop-blur-md sm:px-8 lg:hidden">
        <Link href="/individual" aria-label="Cactus home">
          <Wordmark />
        </Link>
        <div className="flex items-center gap-1">
          <FeedbackButton />
          <div className="flex items-center">
            <SearchButton />
            <Island name="NotificationsButton" props={{ count: newCount }} />
            <MessagesButton />
          </div>
        </div>
        <HolidayLights />
      </header>

      <main className="mx-auto w-full max-w-5xl px-6 pt-7 pb-28 sm:px-10 lg:px-14 lg:pt-12 lg:pb-16">
        {children}
      </main>

      <Suspense>
        <TabBar />
      </Suspense>
      <ServerNotice />
      <WaitingGate />
      <Island name="LivePrices" props={{}} />
    </div>
  );
}
