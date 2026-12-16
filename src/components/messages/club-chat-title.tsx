"use client";

import { useBooks } from "@/lib/books";

/** A real club's name and members, for its chat header (the page can't know them ahead of time). */
export function ClubChatTitle({ slug, part }: { slug: string; part: "name" | "members" }) {
  const club = useBooks().get(slug);
  if (part === "name") return <>{club?.name ?? "Club chat"}</>;
  return <>{club?.members.join(", ") ?? ""}</>;
}
