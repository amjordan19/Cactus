import { Island } from "@/components/islands/island";

export const metadata = { title: "Welcome" };

/** The black splash, kept to compare with the green one. */
export default function WelcomeBlackPage() {
  return <Island name="Splash" props={{ variant: "black" }} />;
}
