import { redirect } from "next/navigation";

/** Opening the app starts at the splash screen. */
export default function Root() {
  redirect("/welcome");
}
