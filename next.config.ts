import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Only use "standalone" when building inside Docker (DOCKER_BUILD is set in Dockerfile.prod).
  // On Vercel and with `pnpm dev` this stays undefined, so nothing changes there.
  output: process.env.DOCKER_BUILD ? "standalone" : undefined,
  /* config options here */
  cacheComponents: true,
  // 75 is the default; 90 is used for the large Lumina slider photos so they stay crisp when resized.
  images: { qualities: [75, 90] },
  partialPrefetching: true,
  poweredByHeader: false,
  // The Orbit page used to live at /pages/nike-orbit; keep old links working.
  async redirects() {
    return [{ source: "/pages/nike-orbit", destination: "/pages/orbit", permanent: true }];
  },
  // Basic security headers on every page.
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" }, // browsers must trust the declared file type
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }, // other sites only see the domain
        { key: "X-Frame-Options", value: "SAMEORIGIN" }, // the store can't be framed by other sites (clickjacking)
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    }];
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