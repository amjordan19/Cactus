/** Sample notifications until real ones exist. The first few count as new. */
export type Notice = {
  id: string;
  kind: "vote" | "setting" | "reply" | "like" | "trade" | "price";
  text: string;
  href: string;
  time: string;
};

export const notices: Notice[] = [
  { id: "a1", kind: "vote", text: "Sam proposed Buy 2 QQQ in Weekend Ledger. Your vote is needed.", href: "/clubs/weekend-ledger", time: "12m" },
  { id: "a2", kind: "reply", text: "Leo replied to Sam's post: “How much of the cash would it use?”", href: "/social", time: "5m" },
  { id: "a3", kind: "setting", text: "Maya proposed changing Voting time in Dorm Room Fund.", href: "/messages/dorm-room-fund", time: "2h" },
  { id: "a4", kind: "price", text: "NVDA is up 3.1% today. It's on your watchlist.", href: "/stocks/NVDA", time: "3h" },
  { id: "a5", kind: "like", text: "Omar and 3 others liked your post about $SPY.", href: "/social", time: "Yesterday" },
  { id: "a6", kind: "trade", text: "Dorm Room Fund bought 3 QQQ after a 3–0 vote.", href: "/clubs/dorm-room-fund", time: "Nov 26" },
];

/** How many notifications are new before you open the page. */
export const newCount = 3;
