import type { Metadata } from "next";
import { Suspense } from "react";
import { Footer, HowItWorks, Questions, Video } from "@/components/site/landing";
import { InvitePage } from "@/components/waiting/invite";
import { SITE_URL } from "@/lib/signups";

const title = "Your friend invited you to their investment club";
const description = "Join on Cactus and vote together on which stocks to buy. For now, it’s all practice money.";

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
    images: [{ url: "/join/opengraph-image.png", width: 1200, height: 630, alt: "Cactus. Turn your group chat into an investment club." }],
  },
  twitter: { card: "summary_large_image" },
};

/** /invite/<club code>/<who invited you>. The page reads the address itself, so it's the same for every link. */
export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#03031c]" />}>
      <InvitePage
        about={
          <>
            <Video />
            <HowItWorks />
            <Questions invited />
          </>
        }
        footer={<Footer />}
      />
    </Suspense>
  );
}
