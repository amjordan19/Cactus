import { clubs, watchlist, type ChatItem, type Proposal } from "./sample-portfolio";
import { getSymbolSeries } from "./sample-market";
import { people } from "./people";
import type { VoteCardProposal } from "@/components/messages/chat-vote";

/** One conversation in Messages: a club's group chat or a one-on-one chat. */
export type Conversation = {
  id: string;
  kind: "club" | "dm";
  name: string;
  members: string[];
  items: ChatItem[];
  proposal?: Proposal;
  unread: number;
  /** A one-on-one with a real account: messages come from the server. */
  remote?: boolean;
};


const clubChats: Conversation[] = clubs.map((c, i) => ({
  id: c.slug,
  kind: "club",
  name: c.name,
  members: c.members,
  items: c.chat,
  proposal: c.proposal,
  unread: i === 0 ? 3 : 0,
}));

/** Sample clubs' chats. A fresh account is in none of them, so they aren't in your inbox. */
export const conversations: Conversation[] = clubChats;

/** A one-on-one you haven't started yet, for every other person on Cactus. Id = their handle. */
export const newDms: Conversation[] = people
  .filter((p) => !conversations.some((c) => c.id === p.handle))
  .map((p) => ({ id: p.handle, kind: "dm", name: p.name, members: ["You", p.name.split(" ")[0]], items: [], unread: 0 }));

export function getConversation(id: string) {
  return conversations.find((c) => c.id === id) ?? newDms.find((c) => c.id === id);
}

/** A fresh account has nothing unread. */
export const unreadTotal = 0;

/** Short preview of the last line, for the inbox list. */
export function preview(c: Conversation) {
  const last = c.items[c.items.length - 1];
  if (!last) return { text: "", time: "" };
  const who = (from: string) => (from === "You" ? "You: " : c.kind === "club" ? `${from}: ` : "");
  if (last.type === "msg") return { text: who(last.from) + last.text, time: last.time };
  if (last.type === "post") return { text: `${who(last.from)}Shared a post`, time: last.time };
  if (last.type === "proposal")
    return { text: last.ref?.endsWith("-setting") ? "Proposed a settings change" : "New trade proposal", time: last.time };
  return { text: last.text, time: last.time };
}

/** The sample open proposal of a club, in the shape the vote card uses. */
export function sampleVote(slug: string): VoteCardProposal | undefined {
  const c = clubs.find((x) => x.slug === slug);
  if (!c?.proposal) return undefined;
  const p = c.proposal;
  return {
    id: `${slug}-sample`,
    action: p.action,
    symbol: p.symbol,
    shares: p.shares,
    price: p.price,
    proposer: p.proposer,
    note: p.note,
    yes: p.yes,
    no: p.no,
    needed: p.needed,
    closesIn: p.closesIn,
    club: c.name,
  };
}

/** A sample settings-change vote: Dorm Room Fund wants longer voting time. */
const sampleSettingVotes: Record<string, VoteCardProposal[]> = {
  "dorm-room-fund": [
    {
      id: "dorm-room-fund-setting",
      change: {
        club: "dorm-room-fund",
        settingId: "club.votingTime",
        label: "Time to vote",
        from: "30 minutes",
        to: "1 hour",
        value: "1h",
      },
      proposer: "Maya",
      note: "30 minutes is too short when we're in class.",
      yes: 2,
      no: 0,
      needed: 3,
      closesIn: "Closes in 3h",
      club: "Dorm Room Fund",
    },
  ],
};

/** Every sample open vote of a club: trades and settings changes. */
export function sampleVotes(slug: string): VoteCardProposal[] {
  const trade = sampleVote(slug);
  return [...(trade ? [trade] : []), ...(sampleSettingVotes[slug] ?? [])];
}

/** Small, serializable list of chats for pickers (e.g. Send to a chat): one-on-ones with people. */
export const chatTargets = newDms.map((c) => ({ id: c.id, name: c.name, kind: c.kind }));

/** Stocks you can propose in the sample app, with a sample price. */
export function proposableStocks() {
  const list = [{ symbol: "SPY", name: "SPDR S&P 500 ETF Trust", price: getSymbolSeries("SPY", "1D").at(-1)!.v }];
  for (const w of watchlist) list.push({ symbol: w.symbol, name: w.name, price: w.price });
  return list;
}

/** Majority of members: the default yes votes needed to pass. */
export const majority = (members: number) => Math.floor(members / 2) + 1;

/** What the proposal form needs to know about each club. */
export function proposalClubs() {
  return clubs.map((c) => ({
    slug: c.slug,
    name: c.name,
    cash: c.cash,
    needed: majority(c.members.length),
    holdings: c.holdings.map((h) => ({ symbol: h.symbol, shares: h.shares })),
  }));
}
