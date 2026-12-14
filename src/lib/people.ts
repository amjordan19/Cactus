import { feed } from "./sample-feed";
import { clubs } from "./sample-portfolio";

/** Someone on Cactus Social. Sample people until accounts exist. */
export type Person = {
  handle: string;
  name: string;
  bio: string;
  clubs: { slug: string; name: string }[];
  /** Sample return on their individual account over the last month, in %. */
  month: number;
};

const months: Record<string, number> = {
  leo: 6.8, sam: 2.1, maya: 3.4, omar: 1.2, nina: -0.8, priya: 0.6,
  jordan: -2.3, grace: 1.5, alex: 4.9, theo: 1.1, ivy: 0.9, marcus: -1.7,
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

const firstName = (name: string) => name.split(" ")[0];

export const people: Person[] = [...new Map(feed.map((p) => [p.handle, p.author])).entries()].map(([handle, name]) => ({
  handle,
  name,
  bio: bios[handle] ?? "",
  clubs: clubs.filter((c) => c.members.includes(firstName(name))).map((c) => ({ slug: c.slug, name: c.name })),
  month: months[handle] ?? 0,
}));

export const findPerson = (handle: string) => people.find((p) => p.handle === handle);
/** Handle for a name, when that person has a profile. */
export const handleFor = (name: string) => people.find((p) => p.name === name || firstName(p.name) === name)?.handle;

/** Who you follow until you change it. */
export const defaultFollows: string[] = [];
