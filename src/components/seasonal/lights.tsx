/**
 * A string of tiny lights in the logo's red and green, hung along the bottom
 * edge of the top bar while the Christmas look is on. They glow softly, one
 * color then the other.
 */
export function HolidayLights({ className }: { className?: string }) {
  return <span aria-hidden="true" className={`season-christmas season-lights ${className ?? ""}`} />;
}

/** The brand kit's Santa hat, sized to sit on the logo's green bar. */
export function LogoHat() {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/holiday/hat.png" alt="" aria-hidden="true" className="season-christmas season-hat" />
  );
}
