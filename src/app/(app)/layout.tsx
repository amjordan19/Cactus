import { AppShell } from "@/components/layout/app-shell";
import { MarketGuard } from "@/components/layout/market-guard";
import { market } from "@/lib/market-snapshot";

const data = JSON.stringify(market).replace(/</g, "\\u003c");

/**
 * Every signed-in screen sits inside the app frame (sidebar, top bar, tabs).
 * The saved prices travel in the page itself, which only people with the full
 * app can load (src/proxy.ts), and never in the shared JavaScript.
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: `window.__cactusMarket=${data}` }} />
      <MarketGuard>
        <AppShell>{children}</AppShell>
      </MarketGuard>
    </>
  );
}
