import { conversations, newDms, preview } from "@/lib/sample-chats";
import { Island } from "@/components/islands/island";
import { avatarTones } from "./chat-parts";

/** Messages list: club group chats and one-on-ones. */
export function Inbox() {
  const rows = conversations.map((c, i) => {
    const pv = preview(c);
    return { id: c.id, name: c.name, kind: c.kind, unread: c.unread, text: pv.text, time: pv.time, tone: avatarTones[(i + 1) % avatarTones.length] };
  });
  // Chats you could start: listed once you've sent something.
  const extra = newDms.map((c, i) => ({ id: c.id, name: c.name, kind: c.kind, unread: 0, text: "", time: "", tone: avatarTones[(i + 3) % avatarTones.length] }));
  return <Island name="InboxList" props={{ rows, extra }} />;
}
