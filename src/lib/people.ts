import { backendOn } from "./backend";
import { feed } from "./sample-feed";
import { clubs } from "./sample-portfolio";

/** Someone on Cactus Social. Sample people until accounts exist. */
export type Person = {
  handle: string;
  name: string;
  bio: string;
  clubs: { slug: string; name: string }[];
  /** Sample counts until accounts exist. */
  followers: number;
  following: number;
  /** A real account: the profile loads from the server by handle. */
  remote?: boolean;
};


const bios: Record<string, string> = {
  "danio": "the cat is named Dividend",
  "hweiss": "I read the footnotes.",
  "priyav": "New to this. Asking a lot.",
  "bigmike_": "",
  "waltj52": "Retired mail carrier. Mostly fishing.",
  "tess_h": "Denver. Costco member since birth.",
  "eli_b04": "econ major, unfortunately",
  "kofim": "Chips, space, bad puns.",
  "junebug": "plants > stocks but only just",
  "louf": "Records and value stocks. Both are overpriced now.",
  "sophtran": "Nurse, night shift.",
  "rubenalv": "Usually wrong slowly.",
  "carmen_o": "Two sentences before every buy.",
  "mtrem": "Mostly cash."
};

// Sample follower / following counts.
const counts: Record<string, [number, number]> = {"danio": [31, 44], "hweiss": [27, 12], "priyav": [9, 38], "bigmike_": [52, 61], "waltj52": [88, 14], "tess_h": [36, 40], "eli_b04": [6, 57], "kofim": [24, 29], "junebug": [13, 22], "louf": [19, 8], "sophtran": [22, 31], "rubenalv": [41, 17], "carmen_o": [34, 26], "mtrem": [12, 5]};

/** Sample people with a picture (pets, places and things in public/demo); the rest keep their initials. */
const withPhoto = new Set(["bigmike_", "carmen_o", "danio", "junebug", "kofim", "louf", "priyav", "rubenalv", "sophtran", "waltj52"]);
export const photoOf = (name: string) => {
  const p = backendOn ? undefined : people.find((x) => x.name === name || firstName(x.name) === name);
  return p && withPhoto.has(p.handle) ? `/demo/${p.handle}.jpg` : undefined;
};

const firstName = (name: string) => name.split(" ")[0];

export const people: Person[] = [...new Map(feed.map((p) => [p.handle, p.author])).entries()].map(([handle, name]) => ({
  handle,
  name,
  bio: bios[handle] ?? "",
  clubs: clubs.filter((c) => c.members.includes(name) || c.members.includes(firstName(name))).map((c) => ({ slug: c.slug, name: c.name })),
  followers: counts[handle]?.[0] ?? 0,
  following: counts[handle]?.[1] ?? 0,
}));

export const findPerson = (handle: string) => people.find((p) => p.handle === handle);
/** Handle for a name, when that person has a profile. */
export const handleFor = (name: string) => people.find((p) => p.name === name || firstName(p.name) === name)?.handle;

/** Who you follow until you change it. */
export const defaultFollows: string[] = [];
