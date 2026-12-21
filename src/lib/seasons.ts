/**
 * Seasonal looks: small decorations the app wears for a holiday, switched on
 * by date. Each season names its window (month and day, both ends included;
 * a window may wrap past New Year's). The boot script below sets
 * <html data-season="..."> before the first paint, and CSS shows each
 * season's touches only while that attribute matches, so nothing flashes.
 *
 * To add a season: add it here, then give it its decorations in
 * components/seasonal and globals.css (see "Seasonal looks").
 */
export type Season = {
  id: "christmas" | "halloween";
  /** [month, day], 1-based. */
  from: [number, number];
  to: [number, number];
  /** Off until its decorations are drawn. */
  ready: boolean;
};

export const seasons: Season[] = [
  // Switched off early on Dec 21, 2026 at Andrew's request. Set ready back to true next December.
  { id: "christmas", from: [12, 1], to: [1, 1], ready: false },
  { id: "halloween", from: [10, 20], to: [10, 31], ready: false },
];

/** The season on a given day, if any. */
export function seasonOn(date: Date): Season["id"] | undefined {
  const md = (date.getMonth() + 1) * 100 + date.getDate();
  for (const s of seasons) {
    if (!s.ready) continue;
    const a = s.from[0] * 100 + s.from[1];
    const b = s.to[0] * 100 + s.to[1];
    if (a <= b ? md >= a && md <= b : md >= a || md <= b) return s.id;
  }
  return undefined;
}

const windows = seasons.filter((s) => s.ready).map((s) => [s.id, s.from[0] * 100 + s.from[1], s.to[0] * 100 + s.to[1]]);

/** Runs in <head>: the same check as seasonOn, on the device's own date. */
export const seasonBootScript = `try{var d=new Date(),q=new URLSearchParams(location.search).get("season"),md=(d.getMonth()+1)*100+d.getDate(),w=${JSON.stringify(
  windows,
)};for(var i=0;i<w.length;i++){var a=w[i][1],b=w[i][2];if(a<=b?md>=a&&md<=b:md>=a||md<=b){document.documentElement.dataset.season=w[i][0];break}}if(q)document.documentElement.dataset.season=q}catch(e){}`;
