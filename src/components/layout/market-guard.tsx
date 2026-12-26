"use client";

import { useEffect } from "react";
import { marketLoaded } from "@/lib/market-snapshot";

/** Prices come with a full page load. If you got here by an in-app link from outside the app, load the page. */
export function MarketGuard({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (marketLoaded) return;
    // After the address bar has caught up with the new page.
    const t = setTimeout(() => location.reload(), 50);
    return () => clearTimeout(t);
  }, []);
  return marketLoaded ? children : null;
}
