import { redirect } from "next/navigation";

/** Your individual portfolio is the home screen. */
export default function Home() {
  redirect("/individual");
}
