import type { NextConfig } from "next";

const INTERNAL_API_URL = process.env.INTERNAL_API_URL || "http://localhost:5000";

const nextConfig: NextConfig = {
  reactCompiler: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },
  async rewrites() {
    return [
      { source: "/api/auth/:path*", destination: `${INTERNAL_API_URL}/api/auth/:path*` },
      { source: "/api/v1/:path*", destination: `${INTERNAL_API_URL}/api/v1/:path*` },
    ];
  },
};

export default nextConfig;
