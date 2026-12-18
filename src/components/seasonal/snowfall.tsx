/**
 * Light snow drifting down Home while the Christmas look is on. Pure CSS: a
 * fixed layer that never takes taps, hidden unless <html data-season="christmas">,
 * and still for anyone who turns down motion. Flakes are placed from a fixed
 * pattern so the server and the phone draw the same thing.
 */
const FLAKES = 26;

function flake(i: number) {
  // Spread flakes evenly across, with a little jitter, and vary their pace.
  const j = (n: number) => ((i * n) % 97) / 97;
  return {
    left: `${((i + j(37)) / FLAKES) * 100}%`,
    size: 3 + Math.round(j(53) * 4),
    duration: 14 + Math.round(j(71) * 12),
    delay: -Math.round(j(29) * 26),
    drift: Math.round((j(83) - 0.5) * 60),
    opacity: 0.45 + j(61) * 0.45,
  };
}

export function Snowfall() {
  return (
    <div aria-hidden="true" className="season-christmas season-snow">
      {Array.from({ length: FLAKES }, (_, i) => {
        const f = flake(i);
        return (
          <span
            key={i}
            style={{
              left: f.left,
              width: f.size,
              height: f.size,
              opacity: f.opacity,
              animationDuration: `${f.duration}s`,
              animationDelay: `${f.delay}s`,
              ["--drift" as string]: `${f.drift}px`,
            }}
          />
        );
      })}
    </div>
  );
}
