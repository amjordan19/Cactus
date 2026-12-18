import { cn } from "@/lib/cn";

/**
 * The Cactus candlestick mark: Andrew's official 3D bars (transparent PNG,
 * 432px tall so it stays sharp up to h-36 on 3x screens). Sized by its height.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/brand/mark-3d.png"
      alt=""
      aria-hidden="true"
      draggable={false}
      className={cn("h-6 w-auto aspect-[293/432] select-none", className)}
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
      <LogoMark className="h-7" />
      <span className="text-lg font-semibold tracking-tight">Cactus</span>
    </span>
  );
}
