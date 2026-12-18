import { cn } from "@/lib/cn";
import { LogoHat } from "@/components/seasonal/lights";

/**
 * The Cactus candlestick mark: the brand kit's master logo (344 × 520, bars
 * 100 wide, corner radius 33). Never redraw or restyle it; scale uniformly.
 * Sized by its height.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 344 520" className={cn("h-6 w-auto", className)} aria-hidden="true">
      <rect x="0" y="170" width="100" height="250" rx="33" fill="var(--brand-red)" />
      <rect x="122" y="0" width="100" height="520" rx="33" fill="var(--brand-green)" />
      <rect x="244" y="95" width="100" height="250" rx="33" fill="var(--brand-red)" />
    </svg>
  );
}

/** The mark on its navy tile, as in the app icon. */
export function LogoTile({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex size-9 items-center justify-center rounded-xl bg-navy ring-1 ring-border",
        className,
      )}
    >
      <LogoMark className="h-[62%]" />
    </span>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2", className)}>
      {/* Wears the Santa hat while the Christmas look is on. */}
      <span className="relative inline-flex">
        <LogoMark className="h-7" />
        <LogoHat />
      </span>
      <span className="text-lg font-semibold tracking-tight">Cactus</span>
    </span>
  );
}
