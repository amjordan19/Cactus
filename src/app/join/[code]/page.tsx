import type { Metadata } from "next";
import { Landing } from "@/components/site/landing";
import { SITE_URL } from "@/lib/signups";

const title = "Your friend invited you to Cactus";
const description = "Start a club together and vote on which stocks to buy. For now, it’s all practice money.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { absolute: title },
  description,
  robots: { index: false },
  openGraph: {
    type: "website",
    siteName: "Cactus",
    title,
    description,
    // The website's card (../opengraph-image.png). Setting openGraph here drops the inherited one.
    images: [{ url: "/join/opengraph-image.png", width: 1200, height: 630, alt: "Cactus. Turn your group chat into an investment club." }],
  },
  twitter: { card: "summary_large_image" },
};

/**
 * A friend's invite link. The page is the same for every code, so it stays
 * static: the sign-up form reads the code from the address when it's sent.
 */
export default function InvitePage() {
  return <Landing invited />;
}
