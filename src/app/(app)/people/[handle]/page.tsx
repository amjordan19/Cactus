import { notFound } from "next/navigation";
import { Island } from "@/components/islands/island";
import { findPerson, people } from "@/lib/people";
import { feed } from "@/lib/sample-feed";
import { chatTargets } from "@/lib/sample-chats";

export function generateStaticParams() {
  return [...people.map((p) => ({ handle: p.handle })), { handle: "you" }];
}

export async function generateMetadata({ params }: PageProps<"/people/[handle]">) {
  const { handle } = await params;
  return { title: handle === "you" ? "Your profile" : (findPerson(handle)?.name ?? `@${handle}`) };
}

/** A person on Cactus Social, or your own profile at /people/you. */
export default async function PersonPage({ params }: PageProps<"/people/[handle]">) {
  const { handle } = await params;
  const person =
    handle === "you"
      ? { handle: "you", name: "You", bio: "", clubs: [], followers: 0, following: 0 }
      : (findPerson(handle) ??
        // Anyone else may have a real account: the page looks them up.
        (/^[a-z0-9_]{3,20}$/i.test(handle) ? { handle, name: handle, bio: "", clubs: [], followers: 0, following: 0, remote: true } : null));
  if (!person) notFound();
  return (
    <Island
      name="ProfileView"
      props={{ person, posts: feed.filter((p) => p.handle === handle), targets: chatTargets }}
      className="block"
    />
  );
}
