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
  // "default" keeps the iPhone status bar (time, wifi, battery) in its own
  // strip above the app, tinted by theme-color, instead of drawing over it.
  appleWebApp: { capable: true, title: "Cactus", statusBarStyle: "default" },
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
        {children}
      </body>
    </html>
  );
}
