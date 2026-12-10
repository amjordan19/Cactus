import { clubs, type ChatItem, type Proposal } from "./sample-portfolio";

/** One conversation in Messages: a club's group chat or a one-on-one chat. */
export type Conversation = {
  id: string;
  kind: "club" | "dm";
  name: string;
  members: string[];
  items: ChatItem[];
  proposal?: Proposal;
  unread: number;
};

const dms: Conversation[] = [
  {
    id: "maya",
    kind: "dm",
    name: "Maya Lin",
    members: ["You", "Maya"],
    unread: 2,
    items: [
      { type: "msg", from: "You", text: "Did you see Omar's take on VTI?", time: "Yesterday" },
      { type: "post", from: "Maya", postId: "3", text: "This one? I kind of agree", time: "11:40 AM" },
      { type: "msg", from: "Maya", text: "Might pitch it to Dorm Room Fund next", time: "11:41 AM" },
    ],
  },
  {
    id: "omar",
    kind: "dm",
    name: "Omar Haddad",
    members: ["You", "Omar"],
    unread: 0,
    items: [
      { type: "msg", from: "Omar", text: "Brunch club is thinking about adding QQQ. Thoughts?", time: "Mon" },
      { type: "msg", from: "You", text: "My dorm club holds it. Happy so far.", time: "Mon" },
      { type: "post", from: "You", postId: "2", time: "Mon" },
    ],
  },
];

const clubChats: Conversation[] = clubs.map((c, i) => ({
  id: c.slug,
  kind: "club",
  name: c.name,
  members: c.members,
  items: c.chat,
  proposal: c.proposal,
  unread: i === 0 ? 3 : 0,
}));

/** Most recent first: the club with a live vote, then DMs, then the rest. */
export const conversations: Conversation[] = [clubChats[0], dms[0], clubChats[1], dms[1], ...clubChats.slice(2)];

export function getConversation(id: string) {
  return conversations.find((c) => c.id === id);
}

export const unreadTotal = conversations.reduce((a, c) => a + c.unread, 0);

/** Short preview of the last line, for the inbox list. */
export function preview(c: Conversation) {
  const last = c.items[c.items.length - 1];
  const who = (from: string) => (from === "You" ? "You: " : c.kind === "club" ? `${from}: ` : "");
  if (last.type === "msg") return { text: who(last.from) + last.text, time: last.time };
  if (last.type === "post") return { text: `${who(last.from)}Shared a post`, time: last.time };
  if (last.type === "proposal") return { text: "New proposal", time: last.time };
  return { text: last.text, time: last.time };
}
