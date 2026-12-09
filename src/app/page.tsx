import { redirect } from "next/navigation";

/** Clubs are home base until there is a dashboard. */
export default function Home() {
  redirect("/clubs");
}
