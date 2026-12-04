import type { MetadataRoute } from "next";

const site = "https://ambag-ph.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/privacy", "/terms"].map((path) => ({ url: `${site}${path}` }));
}
