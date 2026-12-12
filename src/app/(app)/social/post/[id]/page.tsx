import { Island } from "@/components/islands/island";
import { feed } from "@/lib/sample-feed";
import { chatTargets } from "@/lib/sample-chats";

export function generateStaticParams() {
  // "__local" is the page used for posts you make on this device.
  return [...feed.map((p) => ({ id: p.id })), { id: "__local" }];
}

export const metadata = { title: "Post" };

/** A post on its own page with its comments. */
export default async function PostPage({ params }: PageProps<"/social/post/[id]">) {
  const { id } = await params;
  const post = feed.find((p) => p.id === id) ?? null;
  return <Island name="PostDetail" props={{ id, post, targets: chatTargets }} className="block" />;
}
