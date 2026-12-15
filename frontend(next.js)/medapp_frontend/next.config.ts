import type { NextConfig } from "next";

const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const apiOrigin = apiUrl?.startsWith("http") ? new URL(apiUrl) : null;

const nextConfig: NextConfig = {
  images: {
    localPatterns: [{ pathname: "/api/uploads/**" }],
    remotePatterns: apiOrigin
      ? [
          {
            protocol: apiOrigin.protocol.slice(0, -1) as "http" | "https",
            hostname: apiOrigin.hostname,
            port: apiOrigin.port,
            pathname: "/uploads/**",
          },
        ]
      : [],
  },
  async rewrites() {
    // Next's image optimizer fetches local image paths from the Next server,
    // while nginx sends browser API requests directly to Spring Boot.
    if (apiUrl === "/api") {
      return [{ source: "/api/:path*", destination: "http://backend:8080/:path*" }];
    }
    return [];
  },
  reactCompiler: true,
};

export default nextConfig;
