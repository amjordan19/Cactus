import { notFound } from "next/navigation";
import { ChatView } from "@/components/messages/chat-view";
import { conversations, getConversation } from "@/lib/sample-chats";

export function generateStaticParams() {
  return conversations.map((c) => ({ id: c.id }));
}

export async function generateMetadata({ params }: PageProps<"/messages/[id]">) {
  const { id } = await params;
  return { title: getConversation(id)?.name ?? "Messages" };
}

/** One conversation. */
export default async function ConversationPage({ params }: PageProps<"/messages/[id]">) {
  const { id } = await params;
  const c = getConversation(id);
  if (!c) notFound();
  return <ChatView c={c} clubHref={c.kind === "club" ? `/clubs/${c.id}` : undefined} />;
}
