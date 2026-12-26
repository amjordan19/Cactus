"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { signedIn } from "@/lib/session";
import { go, homePath } from "@/lib/waiting";

// The master logo's bars (brand kit, 344 × 520), as parts of its box.
// Each rises after the one to its left, so the mark builds left to right.
const bars = [
  { left: "0%", top: "32.69%", height: "48.08%", color: "#FD232F", delay: 0 },
  { left: "35.47%", top: "0%", height: "100%", color: "#0AF97A", delay: 300 },
  { left: "70.93%", top: "18.27%", height: "48.08%", color: "#FD232F", delay: 600 },
];

/**
 * Opening screen: the Cactus mark on Midnight Navy #03031C (fixed so themes never change it), nothing else. Its bars rise
 * one at a time, left to right. Colors are fixed, so it looks
 * the same in every theme. Moves on to Home if you're signed in, or to sign in
 * if not (the name and tagline are there). Tap to skip.
 */
/**
 * Holiday look through New Year's: Obsidian Green, with the brand kit's Santa hat on the green bar. Set to false on Jan 2 (and restore the normal app icons).
 */
const HOLIDAY = false;

export function Splash() {
  const router = useRouter();
  const next = () => go(router, signedIn() ? homePath() : "/login");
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
      className={`fixed inset-0 z-[70] flex cursor-default items-center justify-center ${HOLIDAY ? "bg-[#071510]" : "bg-[#03031C]"}`}
    >
      {/* Plain boxes: transforms on these stay smooth on phones. */}
      <span className="relative block h-36 w-[95.26px]" aria-hidden="true">
        {bars.map((b) => (
          <span
            key={b.left}
            className="splash-bar absolute w-[29.07%] rounded-[9px]"
            style={{ left: b.left, top: b.top, height: b.height, background: b.color, animationDelay: `${b.delay}ms` }}
          />
        ))}
        {HOLIDAY && (
          // The brand kit's Santa hat, dropped onto the green bar.
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/holiday/hat.png" alt="" className="splash-hat absolute top-[-26.88px] left-[26.68%] w-[62.47px] max-w-none" />
        )}
      </span>
    </button>
  );
}
