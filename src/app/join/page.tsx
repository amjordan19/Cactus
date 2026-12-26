import type { Metadata } from "next";
import { Landing } from "@/components/site/landing";
import { SITE_URL } from "@/lib/signups";

const title = "Turn your group chat into an investment club";
const description = "Start a club with your friends and vote on which stocks to buy together. For now, it’s all practice money.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { absolute: `Cactus: ${title}` },
  description,
  openGraph: { type: "website", siteName: "Cactus", url: "/join", title, description },
  twitter: { card: "summary_large_image" },
};

/** The website. Signing up saves an email and gives back an invite link. */
export default function JoinPage() {
  return <Landing />;
}
