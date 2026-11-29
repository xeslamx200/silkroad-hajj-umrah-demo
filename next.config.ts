import type { NextConfig } from "next";

/**
 * Silk Road demo runs entirely client-side from a browser-persisted store,
 * so Cache Components / Partial Prefetching are intentionally left disabled:
 * every route reads local demo data after mount, and keeping hidden routes
 * mounted (Activity) would preserve stale dialogs and forms between screens.
 */
const nextConfig: NextConfig = {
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
