/**
 * Touch handling for charts, in the style of trading apps: a vertical swipe
 * scrolls the page, while a sideways drag or a short press-and-hold scrubs the
 * chart and holds the page still until you let go. A quick tap shows the
 * point under your finger. A mouse scrubs on hover as before.
 *
 * Framework-free so the standalone mockup can use the same code. The element
 * should have `touch-action: pan-y` so the browser keeps vertical scrolling.
 */
export function attachScrub(
  el: HTMLElement,
  on: { scrub: (clientX: number) => void; end: () => void },
): () => void {
  const SLOP = 8; // px of movement before we decide scroll or scrub
  const HOLD = 220; // ms press-and-hold that starts scrubbing
  let start: { x: number; y: number } | null = null;
  let scrubbing = false;
  let moved = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const reset = () => {
    clearTimeout(timer);
    start = null;
    scrubbing = false;
    moved = false;
  };

  const down = (e: PointerEvent) => {
    if (e.pointerType === "mouse") return on.scrub(e.clientX);
    reset();
    start = { x: e.clientX, y: e.clientY };
    const x = e.clientX;
    timer = setTimeout(() => {
      if (!start || moved) return;
      scrubbing = true;
      on.scrub(x);
    }, HOLD);
  };

  const move = (e: PointerEvent) => {
    if (e.pointerType === "mouse") return on.scrub(e.clientX);
    if (!start) return;
    const dx = Math.abs(e.clientX - start.x);
    const dy = Math.abs(e.clientY - start.y);
    if (!scrubbing) {
      if (dx < SLOP && dy < SLOP) return;
      moved = true;
      clearTimeout(timer);
      if (dx > dy) scrubbing = true;
      else return reset(); // vertical: let the page scroll
    }
    on.scrub(e.clientX);
  };

  const up = (e: PointerEvent) => {
    if (e.pointerType === "mouse") return;
    const tap = start && !moved && !scrubbing;
    const wasScrubbing = scrubbing;
    reset();
    if (tap) on.scrub(e.clientX); // tap: show that point and leave it up
    else if (wasScrubbing) on.end();
  };

  const cancel = () => {
    reset();
    on.end();
  };

  const leave = (e: PointerEvent) => {
    if (e.pointerType === "mouse") on.end();
  };

  // Once scrubbing, hold the page still even if the finger drifts vertically.
  const touchmove = (e: TouchEvent) => {
    if (scrubbing && e.cancelable) e.preventDefault();
  };

  // A tap elsewhere, or scrolling, clears a point left up by a tap.
  const outside = (e: PointerEvent) => {
    if (!el.contains(e.target as Node)) on.end();
  };

  el.addEventListener("pointerdown", down);
  el.addEventListener("pointermove", move);
  el.addEventListener("pointerup", up);
  el.addEventListener("pointercancel", cancel);
  el.addEventListener("pointerleave", leave);
  el.addEventListener("touchmove", touchmove, { passive: false });
  document.addEventListener("pointerdown", outside);
  window.addEventListener("scroll", on.end, { passive: true });

  return () => {
    reset();
    el.removeEventListener("pointerdown", down);
    el.removeEventListener("pointermove", move);
    el.removeEventListener("pointerup", up);
    el.removeEventListener("pointercancel", cancel);
    el.removeEventListener("pointerleave", leave);
    el.removeEventListener("touchmove", touchmove);
    document.removeEventListener("pointerdown", outside);
    window.removeEventListener("scroll", on.end);
  };
}
