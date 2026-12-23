import type { NextConfig } from "next";
import packageJson from "./package.json";

/**
 * Pages may only talk to this site. That also holds for libraries, such as
 * newer versions of the pose detection, which report usage to Google.
 */
const contentSecurityPolicy = [
  "connect-src 'self' blob: data:",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const nextConfig: NextConfig = {
  env: {
    // Part of the address of the pose detection files in /public.
    NEXT_PUBLIC_VISION_VERSION:
      packageJson.dependencies["@mediapipe/tasks-vision"],
  },
  cacheComponents: true,
  partialPrefetching: true,
  // Photos for Virtual Try-On are larger than the default limit of 1 MB.
  experimental: { serverActions: { bodySizeLimit: "9mb" } },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(self), microphone=(), geolocation=()",
          },
        ],
      },
      {
        // About 20 MB. The address changes with the version, see visionPath.
        source: "/vision/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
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
