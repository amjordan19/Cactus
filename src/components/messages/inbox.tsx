import { newDms } from "@/lib/sample-chats";
import { Island } from "@/components/islands/island";
import { toneOf } from "@/lib/tones";

/** Messages list. A fresh account has no chats; ones you start show up here. */
export function Inbox() {
  const extra = newDms.map((c) => ({ id: c.id, name: c.name, kind: c.kind, unread: 0, text: "", time: "", tone: toneOf(c.name) }));
  return <Island name="InboxList" props={{ rows: [], extra }} />;
}
