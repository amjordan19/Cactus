import Link from "next/link";
import { cn } from "@/lib/cn";
import { feed } from "@/lib/sample-feed";
import { PostText, TradeCard } from "@/components/activity/feed-list-parts";

export const avatarTones = ["bg-navy", "bg-[#2f6f4f]", "bg-[#8a3b52]", "bg-[#4f5bd5]", "bg-[#b45309]", "bg-[#0e7490]", "bg-[#6d28d9]"];

/** A chat bubble: navy on the right for you, grey on the left for others. */
export function Bubble({ me, text }: { me: boolean; text: string }) {
  return (
    <p
      className={cn(
        "inline-block rounded-2xl px-3.5 py-2 text-left text-[15px] leading-snug whitespace-pre-wrap",
        me ? "rounded-br-md bg-navy text-white dark:bg-foreground dark:text-black" : "rounded-bl-md bg-surface-raised",
      )}
    >
      {text}
    </p>
  );
}

/** A feed post shared into a chat, shown as a compact card. */
export function SharedPost({ postId }: { postId: string }) {
  const post = feed.find((p) => p.id === postId);
  if (!post) return null;
  return (
    <Link
      href="/social"
      className="block w-72 max-w-full rounded-2xl border border-border bg-surface p-3.5 text-left shadow-sm transition-colors hover:border-border-strong"
    >
      <p className="text-xs text-muted">
        <span className="font-semibold text-foreground">{post.author}</span> · Social
      </p>
      <div className="line-clamp-4 text-sm [&>p]:mt-1 [&>p]:text-sm">
        <PostText text={post.text} links={false} />
      </div>
      {post.trade && <TradeCard trade={post.trade} link={false} />}
    </Link>
  );
}

/** Someone else's line in a chat (left side), with their picture and the time. */
export function TheirLine({
  children,
  time,
  name,
  handle,
  photo,
  grouped,
  label,
}: {
  children: React.ReactNode;
  time: string;
  name: string;
  handle: string;
  photo?: string | null;
  grouped?: boolean;
  /** Shown above the first line in a group chat. */
  label?: string;
}) {
  return (
    <li className={cn("flex items-end gap-2", grouped ? "pt-0.5" : "pt-3")}>
      <Link
        href={`/people/${handle}`}
        aria-label={`${name}'s profile`}
        tabIndex={grouped ? -1 : undefined}
        className={cn("flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-full text-[11px] font-semibold text-white", avatarTones[2], grouped && "invisible")}
      >
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt="" className="size-full object-cover" />
        ) : (
          name[0]
        )}
      </Link>
      <div className="flex max-w-[78%] flex-col items-start gap-1">
        {label && <p className="ml-1 text-xs text-muted">{label}</p>}
        {children}
        <p className="ml-1 text-[11px] text-subtle">{time}</p>
      </div>
    </li>
  );
}

/** Your own line in a chat (right side), with its time. */
export function MyLine({ children, time }: { children: React.ReactNode; time: string }) {
  return (
    <li className="flex justify-end pt-3">
      <div className="flex max-w-[78%] flex-col items-end gap-1">
        {children}
        <p className="mr-1 text-[11px] text-subtle">{time}</p>
      </div>
    </li>
  );
}
