import { Inbox } from "@/components/messages/inbox";

export const metadata = { title: "Messages" };

/** All your chats: clubs and one-on-ones. */
export default function MessagesPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-6 text-2xl font-semibold tracking-tight sm:text-3xl">Messages</h1>
      <Inbox />
      <p className="mt-3 text-xs text-subtle">Sample chats. Club chats show proposals, votes and trades as they happen.</p>
    </div>
  );
}
