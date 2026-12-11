import { Island } from "@/components/islands/island";
import { feed } from "@/lib/sample-feed";
import { chatTargets } from "@/lib/sample-chats";

export const metadata = { title: "Social" };

/** A feed about stocks only: takes, trades and news from people and clubs. */
export default function SocialPage() {
  return (
    <>
      <h1 className="mb-6 text-2xl font-semibold tracking-tight sm:text-3xl">Social</h1>
      <Island name="SocialFeed" props={{ posts: feed, targets: chatTargets }} />
    </>
  );
}
