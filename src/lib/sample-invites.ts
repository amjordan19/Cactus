import type { MyClub } from "./local-store";

/** Sample invites waiting for you, so joining can be tried before accounts exist. */
export type SampleInvite = Omit<MyClub, "at"> & { from: string; blurb: string };

export const sampleInvites: SampleInvite[] = [
  {
    slug: "riverside-value",
    code: "RIVER8",
    name: "Riverside Value Club",
    from: "Nina",
    blurb: "Dividend stocks, long holds",
    members: ["Nina", "Caleb", "Rosa", "You"],
    start: 12_000,
    trades: [
      { symbol: "JNJ", shares: 10, price: 248.6, at: Date.UTC(2026, 10, 3, 15) },
      { symbol: "KO", shares: 25, price: 92.4, at: Date.UTC(2026, 10, 10, 15) },
    ],
    joinedFrom: "Nina",
  },
  {
    slug: "chip-squad",
    code: "CHIPS5",
    name: "Chip Squad",
    from: "Leo",
    blurb: "Semiconductors only",
    members: ["Leo", "Ari", "You"],
    start: 6_000,
    trades: [{ symbol: "AMD", shares: 6, price: 389.2, at: Date.UTC(2026, 10, 18, 15) }],
    joinedFrom: "Leo",
  },
];

/** Members already in an invite's club (everyone but you). */
export const othersIn = (inv: SampleInvite) => inv.members.filter((m) => m !== "You");
