import { cn } from "@/lib/cn";

/** The Cactus candlestick mark. Sized by its height; width follows the 3:5 aspect. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="275 125 450 750" overflow="visible"
      className={cn("h-6 w-auto", className)}
      aria-hidden="true"
    >
      <rect x="275" y="401" width="124" height="310" rx="37" fill="var(--brand-red)" />
      <rect x="438" y="125" width="124" height="750" rx="37" fill="var(--brand-green)" />
      <rect x="601" y="275" width="124" height="311" rx="37" fill="var(--brand-red)" />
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
      <LogoMark className="h-7" />
      <span className="text-lg font-semibold tracking-tight">Cactus</span>
    </span>
  );
}
