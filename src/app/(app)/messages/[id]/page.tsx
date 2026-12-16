import { notFound } from "next/navigation";
import { ChatView } from "@/components/messages/chat-view";
import { conversations, getConversation, newDms } from "@/lib/sample-chats";

export function generateStaticParams() {
  return [...conversations, ...newDms].map((c) => ({ id: c.id }));
}

export async function generateMetadata({ params }: PageProps<"/messages/[id]">) {
  const { id } = await params;
  return { title: getConversation(id)?.name ?? `@${id}` };
}

/** One conversation. */
export default async function ConversationPage({ params }: PageProps<"/messages/[id]">) {
  const { id } = await params;
  // Anyone not in the sample data may be a real account: a chat with them by @handle.
  const c =
    getConversation(id) ??
    (/^[a-z0-9_]{3,20}$/i.test(id)
      ? { id, kind: "dm" as const, name: `@${id}`, members: ["You", id], items: [], unread: 0, remote: true }
      : // A real club's chat, by its slug (name-xxxx).
        /^[a-z0-9-]{1,60}-[a-z0-9]{4}$/.test(id)
        ? { id, kind: "club" as const, name: "Club chat", members: [], items: [], unread: 0, remote: true }
        : undefined);
  if (!c) notFound();
  return <ChatView c={c} />;
}
