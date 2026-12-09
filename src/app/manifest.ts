import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Cactus",
    short_name: "Cactus",
    description: "Invest together with your club.",
    start_url: "/portfolio",
    display: "standalone",
    background_color: "#0b0b26",
    theme_color: "#0b0b26",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
