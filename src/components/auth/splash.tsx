"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { signedIn } from "@/lib/session";

// The mark's bars, as parts of its box (from the logo's 358 × 613 artwork).
// Each rises after the one to its left, so the mark builds left to right.
const bars = [
  { left: "0%", top: "34.09%", height: "43.39%", color: "#FD152F", delay: 0 },
  { left: "35.75%", top: "0%", height: "100%", color: "#18FC68", delay: 300 },
  { left: "71.51%", top: "20.72%", height: "43.39%", color: "#FD152F", delay: 600 },
];

/**
 * Opening screen: the Cactus mark on near-black navy #00001E (fixed so themes never change it), nothing else. Its bars rise
 * one at a time, left to right. Colors are fixed, so it looks
 * the same in every theme. Moves on to Home if you're signed in, or to sign in
 * if not (the name and tagline are there). Tap to skip.
 */
export function Splash() {
  const router = useRouter();
  const next = () => router.replace(signedIn() ? "/individual" : "/login");
  useEffect(() => {
    const t = setTimeout(next, 2000);
    // Black status bar strip on phones while the splash shows, then the theme's again.
    const meta = document.querySelector('meta[name="theme-color"]');
    const was = meta?.getAttribute("content");
    meta?.setAttribute("content", "#00001E");
    return () => {
      clearTimeout(t);
      if (was) meta?.setAttribute("content", was);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <button
      type="button"
      onClick={next}
      aria-label="Continue"
      className="fixed inset-0 flex cursor-default items-center justify-center bg-[#00001E]"
    >
      {/* Plain boxes: transforms on these stay smooth on phones. */}
      <span className="relative block h-36 w-[84px]" aria-hidden="true">
        {bars.map((b) => (
          <span
            key={b.left}
            className="splash-bar absolute w-[28.49%] rounded-full"
            style={{ left: b.left, top: b.top, height: b.height, background: b.color, animationDelay: `${b.delay}ms` }}
          />
        ))}
      </span>
    </button>
  );
}
