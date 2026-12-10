"use client";

import { useSyncExternalStore } from "react";
import { newsTime, type NewsItem } from "@/lib/sample-news";

let now = 0;
function subscribe(cb: () => void) {
  now = Date.now();
  cb();
  const t = setInterval(() => {
    now = Date.now();
    cb();
  }, 60000);
  return () => clearInterval(t);
}

/** "25m" style age of a story. Live ages fill in after the page loads (the clock isn't read while prerendering). */
export function NewsTime({ item }: { item: NewsItem }) {
  const t = useSyncExternalStore(subscribe, () => now, () => 0);
  if (item.time || !item.at) return <>{item.time}</>;
  return t ? <>{newsTime(item, t)}</> : null;
}
