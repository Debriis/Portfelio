import type { NextConfig } from "next";
import path from "node:path";
const backendOrigin = (process.env.BACKEND_ORIGIN || "http://127.0.0.1:3001")
  .trim().replace(/\/+$/, "");
const config: NextConfig = {
  turbopack: { root: path.resolve(process.cwd(), "..") },
  devIndicators: false,
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: backendOrigin + "/api/:path*",
      },
    ];
  },
};
export default config;
