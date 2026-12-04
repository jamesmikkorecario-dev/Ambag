import type { MetadataRoute } from "next";

// /sign-in stays crawlable so crawlers can read its noindex (a disallowed URL can still be indexed from links).
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: ["/", "/privacy", "/terms"], disallow: ["/app", "/auth"] },
    sitemap: "https://ambag-ph.vercel.app/sitemap.xml",
  };
}
