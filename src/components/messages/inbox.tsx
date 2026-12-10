import Link from "next/link";
import { Users } from "lucide-react";
import { cn } from "@/lib/cn";
import { conversations, preview } from "@/lib/sample-chats";
import { avatarTones } from "./chat-view";

/** Every chat in one list: club group chats and one-on-ones, newest first. */
export function Inbox() {
  return (
    <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
      {conversations.map((c, i) => {
        const pv = preview(c);
        return (
          <li key={c.id}>
            <Link href={`/messages/${c.id}`} className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-surface-raised/60 sm:px-5">
              <span
                className={cn(
                  "flex size-11 shrink-0 items-center justify-center text-sm font-semibold text-white",
                  c.kind === "club" ? "rounded-xl bg-navy dark:bg-surface-hover" : cn("rounded-full", avatarTones[(i + 1) % avatarTones.length]),
                )}
              >
                {c.kind === "club" ? <Users className="size-5" /> : c.name[0]}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-3">
                  <p className={cn("truncate text-sm", c.unread ? "font-bold" : "font-semibold")}>{c.name}</p>
                  <span className="shrink-0 text-xs text-subtle">{pv.time}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <p className={cn("truncate text-sm", c.unread ? "text-foreground" : "text-muted")}>{pv.text}</p>
                  {c.unread > 0 && (
                    <span className="tabular flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-loss px-1.5 text-[11px] font-bold text-white dark:text-black">
                      {c.unread}
                    </span>
                  )}
                </div>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
