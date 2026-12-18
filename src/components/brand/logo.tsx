import { cn } from "@/lib/cn";
import { LogoHat } from "@/components/seasonal/lights";

/**
 * The Cactus candlestick mark: the brand kit's master logo (344 × 520, bars
 * 100 wide, corner radius 33). Never redraw or restyle it; scale uniformly.
 * Sized by its height.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    // The kit's master SVG as an image: width and height on the file give
    // Safari the true 344:520 shape, so it never clips the right bar.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/brand/cactus-master.svg"
      width={344}
      height={520}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={cn("h-6 w-auto max-w-none shrink-0 select-none", className)}
    />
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
      <span className="relative inline-flex shrink-0">
        <LogoMark className="h-7" />
        <LogoHat />
      </span>
      <span className="text-lg font-semibold tracking-tight">Cactus</span>
    </span>
  );
}
