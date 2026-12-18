"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { signedIn } from "@/lib/session";

// The mark's bars, as parts of its box (from the logo's 450 × 750 artwork).
// Each rises after the one to its left, so the mark builds left to right.
const bars = [
  { left: "0%", top: "36.8%", height: "41.33%", color: "#FD152F", delay: 0 },
  { left: "36.22%", top: "0%", height: "100%", color: "#18FC68", delay: 300 },
  { left: "72.44%", top: "20%", height: "41.47%", color: "#FD152F", delay: 600 },
];

/**
 * Opening screen: the Cactus mark on near-black navy #00001E (fixed so themes never change it), nothing else. Its bars rise
 * one at a time, left to right. Colors are fixed, so it looks
 * the same in every theme. Moves on to Home if you're signed in, or to sign in
 * if not (the name and tagline are there). Tap to skip.
 */
/**
 * Holiday look through New Year's: dark green, with the Santa hat from
 * Andrew's holiday art on the green bar. Set to false on Jan 2 (and restore the normal app icons).
 */
const HOLIDAY = true;

export function Splash() {
  const router = useRouter();
  const next = () => router.replace(signedIn() ? "/individual" : "/login");
  useEffect(() => {
    const t = setTimeout(next, 2000);
    // Leaves the status bar color alone: iPhone home-screen apps read it at
    // launch, and the splash is the launch screen.
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <button
      type="button"
      onClick={next}
      aria-label="Continue"
      className={`fixed inset-0 flex cursor-default items-center justify-center ${HOLIDAY ? "bg-[#00200f]" : "bg-[#00001E]"}`}
    >
      {/* Plain boxes: transforms on these stay smooth on phones. */}
      <span className="relative block h-36 w-[86px]" aria-hidden="true">
        {bars.map((b) => (
          <span
            key={b.left}
            className="splash-bar absolute w-[27.56%] rounded-[7px]"
            style={{ left: b.left, top: b.top, height: b.height, background: b.color, animationDelay: `${b.delay}ms` }}
          />
        ))}
        {HOLIDAY && (
          // The Santa hat from Andrew's holiday art, dropped onto the green bar.
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/holiday/hat.png" alt="" className="splash-hat absolute top-[-14.4px] left-[25.42%] w-[60.7px] max-w-none" />
        )}
      </span>
    </button>
  );
}
