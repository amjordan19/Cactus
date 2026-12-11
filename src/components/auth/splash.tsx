"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { signedIn } from "@/lib/session";

/**
 * Opening screen: the three candlestick bars rise one after another on navy,
 * then the name fades in. After a moment it moves on to Home if you're
 * signed in, or to sign in if not. Tap to skip.
 */
export function Splash() {
  const router = useRouter();
  const next = () => router.replace(signedIn() ? "/individual" : "/login");
  useEffect(() => {
    const t = setTimeout(next, 1800);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <button
      type="button"
      onClick={next}
      aria-label="Continue"
      className="fixed inset-0 flex cursor-default flex-col items-center justify-center bg-navy text-white"
    >
      <svg viewBox="275 125 450 750" className="h-28 w-auto" aria-hidden="true">
        <rect className="splash-bar" style={{ animationDelay: "0ms" }} x="275" y="401" width="124" height="310" rx="37" fill="var(--brand-red)" />
        <rect className="splash-bar" style={{ animationDelay: "140ms" }} x="438" y="125" width="124" height="750" rx="37" fill="var(--brand-green)" />
        <rect className="splash-bar" style={{ animationDelay: "280ms" }} x="601" y="275" width="124" height="311" rx="37" fill="var(--brand-red)" />
      </svg>
      <span className="splash-fade mt-7 text-3xl font-semibold tracking-tight" style={{ animationDelay: "550ms" }}>
        Cactus
      </span>
      <span className="splash-fade mt-2 text-sm text-white/60" style={{ animationDelay: "700ms" }}>
        Invest together
      </span>
    </button>
  );
}
