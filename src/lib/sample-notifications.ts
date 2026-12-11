/** Sample notifications until real ones exist. The first few count as new. */
export type Notice = {
  id: string;
  kind: "vote" | "setting" | "reply" | "like" | "trade" | "price";
  text: string;
  href: string;
  time: string;
};

/** A fresh account has no notifications yet. */
export const notices: Notice[] = [];

/** How many notifications are new before you open the page. */
export const newCount = 0;
