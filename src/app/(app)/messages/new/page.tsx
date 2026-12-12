import { Island } from "@/components/islands/island";
import { people } from "@/lib/people";

export const metadata = { title: "New message" };

/** Pick someone to message. Opens your chat with them (new or existing). */
export default function NewMessagePage() {
  return (
    <Island
      name="NewMessage"
      props={{ people: people.map((p) => ({ handle: p.handle, name: p.name, bio: p.bio })) }}
      className="block"
    />
  );
}
