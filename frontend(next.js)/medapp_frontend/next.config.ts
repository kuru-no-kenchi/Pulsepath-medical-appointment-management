import type { NextConfig } from "next";

const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const apiOrigin = apiUrl ? new URL(apiUrl) : null;

const nextConfig: NextConfig = {
  images: {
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
  reactCompiler: true,
};

export default nextConfig;
