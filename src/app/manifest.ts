import type { MetadataRoute } from "next";

// Light-theme tokens (globals.css); a manifest has one colour, the dark theme stays in the page's own <meta theme-color>.
const PAPER = "#f1e8de";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/app",
    name: "Ambag",
    short_name: "Ambag",
    description: "Split the bill, not the barkada.",
    start_url: "/app",
    scope: "/",
    display: "standalone",
    background_color: PAPER,
    theme_color: PAPER,
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/pwa-icon/192", sizes: "192x192", type: "image/png" },
      { src: "/pwa-icon/512", sizes: "512x512", type: "image/png" },
    ],
  };
}
