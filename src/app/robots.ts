import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: ["/", "/privacy", "/terms"], disallow: ["/app", "/sign-in", "/auth"] },
    sitemap: "https://ambag-ph.vercel.app/sitemap.xml",
  };
}
