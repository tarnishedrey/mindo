import type { NextConfig } from "next";

const week = "public, max-age=86400, stale-while-revalidate=604800";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/fonts/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      { source: "/mondy/:path*", headers: [{ key: "Cache-Control", value: week }] },
      { source: "/brand/:path*", headers: [{ key: "Cache-Control", value: week }] },
    ];
  },
};

export default nextConfig;
