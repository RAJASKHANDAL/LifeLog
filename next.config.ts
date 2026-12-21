import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // keep the dev badge off the profile card in the sidebar
  devIndicators: { position: "bottom-right" },
  experimental: {
    // JSON imports send a whole log at once (Vercel caps requests at 4.5 MB)
    serverActions: { bodySizeLimit: "4mb" },
    // The dashboard renders only in the browser (days depend on the visitor's timezone),
    // which the dev-only navigation check can't analyse. Pages can still opt in with `instant`.
    instantInsights: { validationLevel: "manual-warning" },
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
