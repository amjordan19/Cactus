import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { unreadTotal } from "@/lib/sample-chats";

/** Chat icon at the top of the app: opens Messages, shows unread count. */
export function MessagesButton() {
  return (
    <Link
      href="/messages"
      aria-label={`Messages, ${unreadTotal} unread`}
      className="relative flex size-10 items-center justify-center rounded-full text-foreground transition-colors hover:bg-surface-raised"
    >
      <MessageCircle className="size-[22px]" />
      {unreadTotal > 0 && (
        <span className="tabular absolute top-0.5 right-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-loss px-1 text-[10px] font-bold text-white ring-2 ring-background dark:text-black">
          {unreadTotal}
        </span>
      )}
    </Link>
  );
}
