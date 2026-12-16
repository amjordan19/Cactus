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
  leo: "Dorm Room Fund. Tech first, questions later.",
  sam: "Weekend Ledger organizer. Index funds and patience.",
  maya: "Learning by doing. Dorm Room Fund.",
  omar: "Broad funds over single stocks.",
  nina: "Sunday Brunch Investors. Coffee and charts.",
  priya: "New to investing, one share at a time.",
  jordan: "Waiting for the dip, every time.",
  grace: "Dividends make me happy.",
  alex: "Here for the memes, staying for the compounding.",
  theo: "Boring portfolios win.",
  ivy: "Banks, rates and the occasional ETF.",
  marcus: "Contrarian on purpose.",
};

// Sample follower / following counts, so profiles look lived in.
const counts: Record<string, [number, number]> = {
  leo: [214, 88], sam: [342, 120], maya: [187, 95], omar: [129, 64], nina: [256, 101], priya: [43, 57],
  jordan: [76, 49], grace: [98, 72], alex: [411, 133], theo: [61, 38], ivy: [152, 80], marcus: [233, 47],
};

const firstName = (name: string) => name.split(" ")[0];

export const people: Person[] = [...new Map(feed.map((p) => [p.handle, p.author])).entries()].map(([handle, name]) => ({
  handle,
  name,
  bio: bios[handle] ?? "",
  clubs: clubs.filter((c) => c.members.includes(firstName(name))).map((c) => ({ slug: c.slug, name: c.name })),
  followers: counts[handle]?.[0] ?? 0,
  following: counts[handle]?.[1] ?? 0,
}));

export const findPerson = (handle: string) => people.find((p) => p.handle === handle);
/** Handle for a name, when that person has a profile. */
export const handleFor = (name: string) => people.find((p) => p.name === name || firstName(p.name) === name)?.handle;

/** Who you follow until you change it. */
export const defaultFollows: string[] = [];
