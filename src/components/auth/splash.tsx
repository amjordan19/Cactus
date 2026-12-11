"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { signedIn } from "@/lib/session";

/** Small seeded random numbers, so the background is the same every time. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

// Faint green candlesticks drifting up behind the logo, and a rising chart line.
const rand = seeded(11);
const candles = Array.from({ length: 13 }, (_, i) => {
  const h = 50 + rand() * 130;
  return {
    x: 10 + i * 30 + rand() * 10,
    y: 60 + rand() * (640 - h),
    h,
    wick: 14 + rand() * 30,
    o: 0.07 + rand() * 0.14,
    delay: Math.round(rand() * 700),
  };
  // Keep the middle clear for the logo and name.
}).filter((c) => c.x < 150 || c.x > 240 || c.y > 560 || c.y + c.h < 260);
const linePts: string[] = [];
for (let i = 0, v = 760; i <= 20; i++) {
  v += rand() * 40 - 30;
  linePts.push(`${i * 20},${Math.max(560, Math.min(780, v)).toFixed(0)}`);
}
const line = `M${linePts.join("L")}`;

/**
 * Opening screen on jet black: the three candlestick bars rise one after
 * another over a field of faint green candles and a glowing chart line, then
 * the name fades in. Moves on to Home if you're signed in, or to sign in if
 * not. Tap to skip.
 */
export function Splash() {
  const router = useRouter();
  const next = () => router.replace(signedIn() ? "/individual" : "/login");
  useEffect(() => {
    const t = setTimeout(next, 2200);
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
      <svg viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden="true">
        <defs>
          <radialGradient id="splash-glow">
            <stop offset="0" stopColor="var(--brand-green)" stopOpacity="0.22" />
            <stop offset="1" stopColor="var(--brand-green)" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="splash-fade-line" x1="0" x2="1">
            <stop offset="0" stopColor="var(--brand-green)" stopOpacity="0" />
            <stop offset="0.35" stopColor="var(--brand-green)" stopOpacity="0.9" />
            <stop offset="1" stopColor="var(--brand-green)" stopOpacity="1" />
          </linearGradient>
        </defs>
        <circle cx="200" cy="380" r="230" fill="url(#splash-glow)" />
        <g className="splash-drift">
          {candles.map((c, i) => (
            <g key={i} opacity={c.o.toFixed(2)}>
              <g className="splash-candle" style={{ animationDelay: `${c.delay}ms` }}>
                <rect x={c.x + 6} y={c.y - c.wick / 2} width="2" height={c.h + c.wick} rx="1" fill="var(--brand-green)" />
                <rect x={c.x} y={c.y} width="14" height={c.h} rx="4.5" fill="var(--brand-green)" />
              </g>
            </g>
          ))}
        </g>
        <path d={line} className="splash-line" stroke="var(--brand-green)" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity="0.12" pathLength="1" />
        <path d={line} className="splash-line" stroke="url(#splash-fade-line)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" fill="none" pathLength="1" />
      </svg>
      {/* The mark as plain boxes: transforms on these stay smooth on phones. */}
      <span className="relative block h-28 w-[67px]" aria-hidden="true">
        <span className="splash-halo absolute -inset-10 rounded-full bg-[radial-gradient(closest-side,rgba(97,232,99,0.28),transparent)]" />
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
      <span className="splash-fade relative mt-7 text-3xl font-semibold tracking-tight" style={{ animationDelay: "550ms" }}>
        Cactus
      </span>
      <span className="splash-fade relative mt-2 text-sm text-white/60" style={{ animationDelay: "700ms" }}>
        Invest together
      </span>
    </button>
  );
}
