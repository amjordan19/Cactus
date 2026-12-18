import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { visualBootScript } from "@/lib/settings-store";
import { seasonBootScript } from "@/lib/seasons";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Cactus", template: "%s · Cactus" },
  description: "Money doesn't grow on trees, it grows on Cactus. Social investing: propose trades, vote as a club, track results.",
  applicationName: "Cactus",
  // "black-translucent": the app draws under the iPhone status bar (time,
  // wifi, battery) and paints that strip itself (.status-strip below), so it
  // follows the app's mode. With "default", iPhone paints the strip from the
  // PHONE's light/dark setting and ignores theme-color, so a dark app on a
  // light phone got a white strip. The time is always white with this style,
  // so the strip is always dark (see --status-strip in globals.css).
  // iPhone saves this when the app is added: changing it needs a re-add.
  appleWebApp: { capable: true, title: "Cactus", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Stops iOS from zooming in when a text box is focused (and staying zoomed).
  // Safari still allows pinch zoom for accessibility.
  maximumScale: 1,
  viewportFit: "cover",
  // No themeColor here: Next would rewrite that tag on every navigation and
  // put it back to white. The boot script adds its own, matching the theme.
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: visualBootScript }} />
        <script dangerouslySetInnerHTML={{ __html: seasonBootScript }} />
      </head>
      <body className="font-sans">
        <div className="status-strip" aria-hidden="true" />
        {children}
      </body>
    </html>
  );
}
