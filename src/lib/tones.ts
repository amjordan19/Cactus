/**
 * A soft tint for a circle with no picture (a ticker without a logo, a person
 * without a photo). The hue is picked from the text, so the same ticker or
 * name always gets the same color. Classes live in globals.css (.tone-*).
 */
export function toneOf(text: string) {
  const n = [...text].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 6;
  return `tone tone-${n}`;
}

/** Up to two initials from a display name ("Leo Park" -> "LP"). */
export function initialsOf(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "?";
  const first = [...words[0]][0] ?? "";
  const last = words.length > 1 ? ([...words[words.length - 1]][0] ?? "") : "";
  return (first + last).toUpperCase();
}
