import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Temporary stock photos for the design mockup (Wikimedia Commons).
    // Remove once Adi's own dish photos are in Supabase Storage.
    remotePatterns: [
      new URL("https://thumb.wikimedia.org/wikipedia/commons/**"),
      new URL("https://upload.wikimedia.org/wikipedia/commons/**"),
    ],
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
