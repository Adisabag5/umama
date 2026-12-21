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
      // Adi's own dish photos, uploaded on the admin page.
      ...(process.env.NEXT_PUBLIC_SUPABASE_URL
        ? [
            new URL(
              `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/dish-photos/**`,
            ),
          ]
        : []),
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
