"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { signedIn } from "@/lib/session";

// Fine film grain, drawn once as a tiny tiled image (no animation, so it costs nothing).
const grain =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.6 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

/**
 * Opening screen on jet black: a soft green glow with fine grain, the three
 * logo bars rise one after another, then the name and tagline come in.
 * Moves on to Home if you're signed in, or to sign in if not. Tap to skip.
 */
export function Splash() {
  const router = useRouter();
  const next = () => router.replace(signedIn() ? "/individual" : "/login");
  useEffect(() => {
    const t = setTimeout(next, 2400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <button
      type="button"
      onClick={next}
      aria-label="Continue"
      className="fixed inset-0 flex cursor-default flex-col items-center justify-center overflow-hidden bg-black text-white"
    >
      {/* Soft green aurora: two large glows that slowly breathe and drift. */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <span className="splash-aurora-a absolute top-[44%] left-1/2 size-[150vmin] rounded-full bg-[radial-gradient(closest-side,rgba(97,232,99,0.34),rgba(97,232,99,0.1)_45%,transparent_72%)]" />
        <span className="splash-aurora-b absolute top-[88%] left-[12%] size-[120vmax] rounded-full bg-[radial-gradient(closest-side,rgba(22,163,94,0.3),transparent_70%)]" />
        <span className="splash-aurora-c absolute top-[6%] left-[92%] size-[90vmax] rounded-full bg-[radial-gradient(closest-side,rgba(45,212,191,0.14),transparent_70%)]" />
        <span className="absolute inset-0 bg-[radial-gradient(130%_90%_at_50%_45%,transparent_55%,rgba(0,0,0,0.7)_100%)]" />
        <span className="absolute inset-0 opacity-[0.07] mix-blend-overlay" style={{ backgroundImage: grain }} />
      </span>
      {/* The mark as plain boxes: transforms on these stay smooth on phones. */}
      <span className="relative block h-28 w-[67px]" aria-hidden="true">
        {[
          { left: "0%", top: "36.8%", height: "41.33%", color: "var(--brand-red)", delay: 0 },
          { left: "36.22%", top: "0%", height: "100%", color: "var(--brand-green)", delay: 120 },
          { left: "72.44%", top: "20%", height: "41.47%", color: "var(--brand-red)", delay: 240 },
        ].map((b) => (
          <span
            key={b.left}
            className="splash-bar absolute w-[27.56%] rounded-[6px]"
            style={{ left: b.left, top: b.top, height: b.height, background: b.color, animationDelay: `${b.delay}ms` }}
          />
        ))}
      </span>
      <span className="splash-word relative mt-8 text-[34px] leading-none font-semibold tracking-[-0.03em]" style={{ animationDelay: "520ms" }}>
        Cactus
      </span>
      <span className="splash-fade relative mt-3 max-w-[17rem] px-4 text-center text-[13px] leading-snug text-balance text-white/55" style={{ animationDelay: "760ms" }}>
        Money doesn&apos;t grow on trees, it grows on Cactus.
      </span>
    </button>
  );
}
