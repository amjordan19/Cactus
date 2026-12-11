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
          <filter id="splash-blur" x="-10%" y="-50%" width="120%" height="200%">
            <feGaussianBlur stdDeviation="6" />
          </filter>
        </defs>
        <circle cx="200" cy="380" r="230" fill="url(#splash-glow)" />
        {candles.map((c, i) => (
          <g key={i} className="splash-candle" style={{ animationDelay: `${c.delay}ms`, opacity: c.o }}>
            <rect x={c.x + 6} y={c.y - c.wick / 2} width="2" height={c.h + c.wick} rx="1" fill="var(--brand-green)" />
            <rect x={c.x} y={c.y} width="14" height={c.h} rx="4.5" fill="var(--brand-green)" />
          </g>
        ))}
        <path d={line} className="splash-line" stroke="var(--brand-green)" strokeWidth="10" fill="none" filter="url(#splash-blur)" opacity="0.5" pathLength="1" />
        <path d={line} className="splash-line" stroke="url(#splash-fade-line)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" fill="none" pathLength="1" />
      </svg>
      <svg viewBox="275 125 450 750" className="relative h-28 w-auto drop-shadow-[0_0_24px_rgba(97,232,99,0.35)]" aria-hidden="true">
        <rect className="splash-bar" style={{ animationDelay: "0ms" }} x="275" y="401" width="124" height="310" rx="37" fill="var(--brand-red)" />
        <rect className="splash-bar" style={{ animationDelay: "140ms" }} x="438" y="125" width="124" height="750" rx="37" fill="var(--brand-green)" />
        <rect className="splash-bar" style={{ animationDelay: "280ms" }} x="601" y="275" width="124" height="311" rx="37" fill="var(--brand-red)" />
      </svg>
      <span className="splash-fade relative mt-7 text-3xl font-semibold tracking-tight" style={{ animationDelay: "550ms" }}>
        Cactus
      </span>
      <span className="splash-fade relative mt-2 text-sm text-white/60" style={{ animationDelay: "700ms" }}>
        Invest together
      </span>
    </button>
  );
}
