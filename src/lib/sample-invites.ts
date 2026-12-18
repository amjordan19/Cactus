import type { MyClub } from "./local-store";

/** Sample invites waiting for you, so joining can be tried before accounts exist. */
export type SampleInvite = Omit<MyClub, "at"> & {
  from: string;
  blurb: string;
  /** Money members put in, less payouts (all-time gain is against this). Defaults to start. */
  paidInTotal?: number;
  /** When the club started (ms). Defaults to its first trade. */
  since?: number;
  /** Real history for the all-time line: starting cash, trades and later money in or out. */
  history?: { start: number; trades: { symbol: string; shares: number; price: number; t: number }[]; deposits: { amount: number; t: number }[] };
};

export const sampleInvites: SampleInvite[] = [
  {
    slug: "riverside-value",
    code: "RIVER8",
    name: "Riverside Value Club",
    from: "Nina",
    blurb: "Dividend stocks, long holds",
    members: ["Nina", "Caleb", "Rosa", "You"],
    start: 12_000,
    since: Date.UTC(2026, 9, 27, 15),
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
    since: Date.UTC(2026, 10, 14, 15),
    trades: [{ symbol: "AMD", shares: 6, price: 389.2, at: Date.UTC(2026, 10, 18, 15) }],
    joinedFrom: "Leo",
  },
];

/** Members already in an invite's club (everyone but you). */
export const othersIn = (inv: SampleInvite) => inv.members.filter((m) => m !== "You");
