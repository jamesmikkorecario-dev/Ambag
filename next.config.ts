import type { NextConfig } from "next";

// Only frame-ancestors: a full CSP would have to allow Next's inline scripts, tesseract/jsdelivr and Supabase.
const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
];

// Not content-hashed, so a day plus stale-while-revalidate rather than immutable.
const stableCache = [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }];
const stableAssets = ["/brand/:path*", "/icon.svg", "/pwa-icon/:size", "/apple-icon", "/opengraph-image", "/manifest.webmanifest"];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  headers: async () => [{ source: "/:path*", headers: securityHeaders }, ...stableAssets.map((source) => ({ source, headers: stableCache }))],
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
