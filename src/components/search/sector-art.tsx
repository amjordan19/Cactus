import type { ReactNode } from "react";

/**
 * Small original illustrations for the sector tiles. Flat shapes in the logo's
 * colors, each on a soft round backdrop with a ground shadow, so the set reads
 * as one family. Fills come from CSS classes (art-* in globals.css), so the
 * art follows light and dark mode.
 */

/** A gear outline: `teeth` flat-topped teeth between radius `ri` and `ro`. */
function gear(cx: number, cy: number, ro: number, ri: number, teeth: number) {
  const pts: string[] = [];
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const at = (r: number, f: number) => {
      const t = a + f * step;
      return `${(cx + r * Math.cos(t)).toFixed(1)},${(cy + r * Math.sin(t)).toFixed(1)}`;
    };
    pts.push(at(ri, 0), at(ri, 0.12), at(ro, 0.22), at(ro, 0.5), at(ri, 0.6));
  }
  return `M${pts.join("L")}Z`;
}

/** A pie slice from angle a to b (degrees, 0 = top, clockwise). */
function slice(cx: number, cy: number, r: number, a: number, b: number) {
  const pt = (d: number) => {
    const t = ((d - 90) * Math.PI) / 180;
    return `${(cx + r * Math.cos(t)).toFixed(1)},${(cy + r * Math.sin(t)).toFixed(1)}`;
  };
  return `M${cx},${cy}L${pt(a)}A${r},${r} 0 ${b - a > 180 ? 1 : 0} 1 ${pt(b)}Z`;
}

const art: Record<string, ReactNode> = {
  technology: (
    <>
      {[34, 44, 54, 64].map((y) => (
        <g key={y}>
          <rect
            x="42"
            y={y}
            width="12"
            height="4"
            rx="2"
            className="art-ink-2"
          />
          <rect
            x="106"
            y={y}
            width="12"
            height="4"
            rx="2"
            className="art-ink-2"
          />
        </g>
      ))}
      {[62, 72, 82, 92].map((x) => (
        <g key={x}>
          <rect
            x={x}
            y="16"
            width="4"
            height="12"
            rx="2"
            className="art-ink-2"
          />
          <rect
            x={x}
            y="72"
            width="4"
            height="12"
            rx="2"
            className="art-ink-2"
          />
        </g>
      ))}
      <rect x="50" y="24" width="60" height="52" rx="11" className="art-ink" />
      <rect
        x="61"
        y="33"
        width="38"
        height="34"
        rx="8"
        fill="var(--brand-navy)"
        stroke="var(--art-ink-2)"
        strokeWidth="2.5"
      />
      {/* The Cactus mark on the chip */}
      <g transform="translate(80 50) scale(0.04) translate(-500 -500)">
        <rect
          x="275"
          y="401"
          width="124"
          height="310"
          rx="37"
          className="art-red"
        />
        <rect
          x="438"
          y="125"
          width="124"
          height="750"
          rx="37"
          className="art-green"
        />
        <rect
          x="601"
          y="275"
          width="124"
          height="311"
          rx="37"
          className="art-red"
        />
      </g>
    </>
  ),
  communication: (
    <>
      <rect x="36" y="24" width="76" height="50" rx="10" className="art-ink" />
      <rect x="42" y="30" width="64" height="38" rx="6" className="art-ink-2" />
      <path
        d="M68 38v22l18-11z"
        className="art-green"
        strokeLinejoin="round"
        stroke="var(--brand-green)"
        strokeWidth="4"
      />
      <rect x="68" y="74" width="12" height="6" className="art-ink" />
      <rect x="58" y="79" width="32" height="5" rx="2.5" className="art-ink" />
      <circle cx="120" cy="28" r="4.5" className="art-red" />
      <path
        d="M120 16a12 12 0 0 1 12 12M120 6a22 22 0 0 1 22 22"
        strokeWidth="4.5"
        className="art-line-red"
      />
    </>
  ),
  consumer: (
    <>
      <path
        d="M64 40v-8a13 13 0 0 1 26 0v8"
        strokeWidth="5"
        className="art-line-green"
      />
      <rect x="50" y="36" width="54" height="46" rx="9" className="art-ink" />
      <rect x="50" y="58" width="54" height="6" className="art-ink-2" />
      <g transform="rotate(-16 108 62)">
        <rect x="96" y="54" width="26" height="16" rx="4" className="art-red" />
        <circle cx="101.5" cy="62" r="2.5" className="art-cut" />
      </g>
    </>
  ),
  staples: (
    <>
      <rect x="58" y="18" width="12" height="14" rx="3" className="art-ink" />
      <rect x="48" y="28" width="32" height="54" rx="10" className="art-ink" />
      <rect x="48" y="46" width="32" height="16" className="art-green" />
      {/* An apple: one body, with its stem and leaf attached at the top. */}
      <g transform="translate(3 0)">
        <path
          d="M101 53c-5-4-19-5-21 9-2 12 6 21 12 21 3 0 6-2 9-2s6 2 9 2c6 0 14-9 12-21-2-14-16-13-21-9z"
          className="art-red"
        />
        <path
          d="M99.5 54c0-5 .5-9 3-13"
          strokeWidth="3.5"
          strokeLinecap="round"
          fill="none"
          stroke="var(--art-ink)"
        />
        <path d="M102 42c3-8 11-10 17-8-2 7-9 10-17 8z" className="art-green" />
      </g>
    </>
  ),
  financials: (
    <>
      <path
        d="M42 38 80 17l38 21z"
        className="art-ink"
        stroke="var(--art-ink)"
        strokeWidth="6"
        strokeLinejoin="round"
      />
      <circle cx="80" cy="30" r="4.5" className="art-green" />
      <rect x="50" y="45" width="10" height="27" rx="5" className="art-green" />
      <rect x="66" y="51" width="10" height="21" rx="5" className="art-red" />
      <rect x="82" y="45" width="10" height="27" rx="5" className="art-green" />
      <rect x="98" y="51" width="10" height="21" rx="5" className="art-red" />
      <rect x="40" y="75" width="80" height="8" rx="4" className="art-ink" />
    </>
  ),
  healthcare: (
    <>
      <rect x="48" y="16" width="64" height="62" rx="18" className="art-ink" />
      <rect x="71" y="26" width="18" height="42" rx="6" className="art-green" />
      <rect x="59" y="38" width="42" height="18" rx="6" className="art-green" />
      <path
        d="M22 86h38l6-10 8 16 6-10h58"
        strokeWidth="4.5"
        className="art-line-red"
      />
    </>
  ),
  industrials: (
    <>
      <path d={gear(66, 50, 32, 25, 9)} className="art-ink" />
      <circle cx="66" cy="50" r="12" className="art-cut" />
      <circle cx="66" cy="50" r="7" className="art-green" />
      <path
        d={gear(110, 30, 17, 13, 7)}
        className="art-red"
        transform="rotate(12 110 30)"
      />
      <circle cx="110" cy="30" r="5" className="art-cut" />
    </>
  ),
  energy: (
    <>
      <circle cx="74" cy="48" r="32" className="art-ink" />
      <path
        d="M79 22 61 52h13l-4 24 21-32H78z"
        className="art-green"
        stroke="var(--brand-green)"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M118 46c9 10 12 18 6 28-4 6-12 6-16 0-5-8-1-16 10-28z"
        className="art-red"
      />
      <path
        d="M116 64c3 4 4 7 1 10-2 2-5 1-6-1-1-3 1-6 5-9z"
        className="art-cut"
      />
    </>
  ),
  utilities: (
    <>
      <circle cx="80" cy="40" r="22" className="art-green" />
      <rect x="69" y="58" width="22" height="9" rx="3" className="art-ink" />
      <rect x="72" y="69" width="16" height="7" rx="3" className="art-ink" />
      <rect x="76" y="78" width="8" height="5" rx="2.5" className="art-ink-2" />
      <path d="m72 46 4-7 4 7 4-7 4 7" strokeWidth="3" className="art-line" />
      <path
        d="M80 4v6M48 16l5 5M112 16l-5 5M38 40h7M115 40h7"
        strokeWidth="4.5"
        className="art-line-red"
      />
    </>
  ),
  materials: (
    <>
      {/* A stack of metal ingots with a raw nugget */}
      <path d="M38 82 43.5 64h31L80 82z" className="art-ink" />
      <path d="M82 82 87.5 64h31l5.5 18z" className="art-ink-2" />
      <path d="M59.5 62 65 44h31l5.5 18z" className="art-green" />
      <rect
        x="46"
        y="68"
        width="25"
        height="2.5"
        rx="1.25"
        className="art-cut"
        opacity="0.3"
      />
      <rect
        x="90"
        y="68"
        width="25"
        height="2.5"
        rx="1.25"
        className="art-cut"
        opacity="0.3"
      />
      <rect
        x="67.5"
        y="48"
        width="25"
        height="2.5"
        rx="1.25"
        className="art-cut"
        opacity="0.45"
      />
      <path
        d="m112 40 6-9h9l5 9-10 10z"
        className="art-red"
        stroke="var(--brand-red)"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M118 31l4 9h10M122 40v10"
        strokeWidth="1.5"
        stroke="var(--art-cut)"
        opacity="0.4"
        fill="none"
      />
    </>
  ),
  "real-estate": (
    <>
      <rect x="86" y="20" width="32" height="62" rx="5" className="art-ink" />
      {[28, 40, 52, 64].map((y) => (
        <g key={y}>
          <rect
            x="93"
            y={y}
            width="7"
            height="6"
            rx="1.5"
            className="art-cut"
          />
          <rect
            x="104"
            y={y}
            width="7"
            height="6"
            rx="1.5"
            className={y === 40 ? "art-green" : "art-cut"}
          />
        </g>
      ))}
      <rect x="44" y="52" width="36" height="30" rx="3" className="art-ink-2" />
      <path
        d="M40 54 62 35l22 19z"
        className="art-green"
        stroke="var(--brand-green)"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <rect x="56" y="64" width="12" height="18" rx="3" className="art-red" />
    </>
  ),
  funds: (
    <>
      <circle cx="68" cy="48" r="30" className="art-ink" />
      <path d={slice(68, 48, 30, 0, 130)} className="art-green" />
      <path
        d={slice(68, 48, 30, 130, 205)}
        className="art-red"
        transform="translate(1.5 5)"
      />
      <circle cx="68" cy="48" r="11" className="art-cut" />
      <rect x="108" y="62" width="8" height="20" rx="4" className="art-green" />
      <rect x="120" y="50" width="8" height="32" rx="4" className="art-green" />
      <rect x="132" y="38" width="8" height="44" rx="4" className="art-green" />
    </>
  ),
};

/** The art for a sector, on its soft panel. Decorative, so hidden from screen readers. */
export function SectorArt({
  slug,
  className,
}: {
  slug: string;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 160 96" className={className} aria-hidden="true">
      <rect width="160" height="96" rx="12" fill="var(--art-bg)" />
      <circle cx="80" cy="50" r="40" className="art-soft" opacity="0.55" />
      <ellipse cx="80" cy="88" rx="46" ry="4" className="art-soft" />
      {art[slug]}
    </svg>
  );
}
