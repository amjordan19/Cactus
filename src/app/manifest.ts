import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Cactus",
    short_name: "Cactus",
    description: "Money doesn't grow on trees, it grows on Cactus. Social investing with your club.",
    start_url: "/welcome",
    display: "standalone",
    // No theme_color: iPhone copies it into the home-screen app when it is
    // added, and a fixed color there paints the status bar strip white in
    // every mode. The page's own theme-color tag follows the chosen mode.
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
