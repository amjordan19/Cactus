import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Line icons for the sectors, drawn on the same 24px grid and stroke weight as
 * the app's other icons (lucide), in white on a solid navy chip. A few icons
 * have one filled part (the `solid` class) that never crosses a line.
 */

/** A gear outline centred on (12, 12): `teeth` flat-topped teeth between radius `ri` and `ro`. */
function gear(ro: number, ri: number, teeth: number) {
  const pts: string[] = [];
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * step - Math.PI / 2;
    const at = (r: number, f: number) => `${(12 + r * Math.cos(a + f * step)).toFixed(2)},${(12 + r * Math.sin(a + f * step)).toFixed(2)}`;
    pts.push(at(ri, 0), at(ri, 0.1), at(ro, 0.22), at(ro, 0.48), at(ri, 0.6));
  }
  return `M${pts.join("L")}Z`;
}

const solid = "fill-current stroke-none";

const icons: Record<string, ReactNode> = {
  technology: (
    <>
      <rect x="6" y="6" width="12" height="12" rx="2.5" />
      <path d="M9.5 3v3M14.5 3v3M9.5 18v3M14.5 18v3M3 9.5h3M3 14.5h3M18 9.5h3M18 14.5h3" />
      <rect x="9.5" y="9.5" width="5" height="5" rx="1.2" className={solid} />
    </>
  ),
  communication: (
    <>
      <rect x="3" y="4.5" width="18" height="12.5" rx="2.5" />
      <path d="M9 20.5h6M12 17v3.5" />
      <path d="M10.4 8.3v5l4.3-2.5z" className={solid} />
    </>
  ),
  consumer: (
    <>
      <path d="M5.5 8.5h13l-1 11.5h-11z" />
      <path d="M9 8.5V7a3 3 0 0 1 6 0v1.5" />
    </>
  ),
  staples: (
    <>
      <path d="M3.5 10h17l-2.2 9.5H5.7z" />
      <path d="M8 10l3-5.5M16 10l-3-5.5M9 13.5v3M12 13.5v3M15 13.5v3" />
    </>
  ),
  financials: (
    <>
      <path d="M3.5 9.75 12 4.75l8.5 5z" />
      <path d="M6.5 12.25v5M10.2 12.25v5M13.8 12.25v5M17.5 12.25v5M3.5 19.75h17" />
    </>
  ),
  healthcare: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="4.5" />
      <path d="M12 8.2v7.6M8.2 12h7.6" strokeWidth="2.5" />
    </>
  ),
  industrials: (
    <>
      <path d={gear(9, 6.8, 8)} />
      <circle cx="12" cy="12" r="2.6" />
    </>
  ),
  energy: <path d="M13.5 2.5 5.5 13.5h6l-1 8 8-11h-6z" />,
  utilities: (
    <>
      <path d="M12 3c3.6 4.1 6 7.2 6 10.5a6 6 0 0 1-12 0C6 10.2 8.4 7.1 12 3z" />
      <path d="M9.2 14a2.8 2.8 0 0 0 2.8 2.8" />
    </>
  ),
  materials: (
    <>
      <path d="M7.5 4.5h9l4 5-8.5 10.5L3.5 9.5z" />
      <path d="M3.5 9.5h17M10 4.5 8.5 9.5l3.5 10.5 3.5-10.5L14 4.5" />
    </>
  ),
  "real-estate": (
    <>
      <path d="M4 10.5 12 4l8 6.5v9.5H4z" />
      <path d="M10 20v-4.5a2 2 0 0 1 4 0V20" />
    </>
  ),
  funds: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 12V3.5A8.5 8.5 0 0 1 20.5 12z" className="fill-current" />
    </>
  ),
};

/** A sector's icon, white on its solid rounded chip. Decorative, so hidden from screen readers. */
export function SectorIcon({ slug, className }: { slug: string; className?: string }) {
  return (
    <span className={cn("inline-flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-navy text-white dark:bg-surface-hover", className)}>
      <svg
        viewBox="0 0 24 24"
        className="size-6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {icons[slug]}
      </svg>
    </span>
  );
}
