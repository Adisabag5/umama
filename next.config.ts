import type { NextConfig } from "next";

// Security headers for every response (CA-12). HSTS leaves out
// includeSubDomains and preload until the domain is chosen: both are hard
// to undo. A full script CSP needs nonces and dynamic rendering: ask Adi.
const SECURITY_HEADERS = [
  { key: "Strict-Transport-Security", value: "max-age=63072000" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  // React Compiler (SU-4): memoizes components automatically.
  reactCompiler: true,
  partialPrefetching: true,
  images: {
    // Temporary stock photos for the design mockup (Wikimedia Commons).
    // Remove once Adi's own dish photos are in Supabase Storage.
    remotePatterns: [
      new URL("https://thumb.wikimedia.org/wikipedia/commons/**"),
      new URL("https://upload.wikimedia.org/wikipedia/commons/**"),
      // Adi's own dish photos, uploaded on the admin page. This file loads
      // before the app, so it reads the address itself (an exception to
      // DA-4 in CLAUDE.md); server/env.ts checks the same setting.
      ...(process.env.NEXT_PUBLIC_SUPABASE_URL
        ? [
            new URL(
              `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/dish-photos/**`,
            ),
          ]
        : []),
    ],
  },
  headers() {
    return Promise.resolve([{ source: "/:path*", headers: SECURITY_HEADERS }]);
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
