import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Only use "standalone" when building inside Docker (DOCKER_BUILD is set in Dockerfile.prod).
  // On Vercel and with `pnpm dev` this stays undefined, so nothing changes there.
  output: process.env.DOCKER_BUILD ? "standalone" : undefined,
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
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