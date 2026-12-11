import { newDms } from "@/lib/sample-chats";
import { Island } from "@/components/islands/island";
import { avatarTones } from "./chat-parts";

/** Messages list. A fresh account has no chats; ones you start show up here. */
export function Inbox() {
  const extra = newDms.map((c, i) => ({ id: c.id, name: c.name, kind: c.kind, unread: 0, text: "", time: "", tone: avatarTones[(i + 3) % avatarTones.length] }));
  return <Island name="InboxList" props={{ rows: [], extra }} />;
}
