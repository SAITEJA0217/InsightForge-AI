import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["puppeteer", "firebase-admin"],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
