import Link from "next/link";
import { SquarePen } from "lucide-react";
import { Inbox } from "@/components/messages/inbox";

export const metadata = { title: "Messages" };

/** All your chats: clubs and one-on-ones. */
export default function MessagesPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Messages</h1>
        <Link
          href="/messages/new"
          className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground hover:brightness-110"
        >
          <SquarePen className="size-4" /> New message
        </Link>
      </div>
      <Inbox />
      <p className="mt-3 text-xs text-subtle">Sample chats. Club chats show proposals, votes and trades as they happen.</p>
    </div>
  );
}
