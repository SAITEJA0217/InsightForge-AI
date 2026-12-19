import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: [
    "puppeteer",
    "puppeteer-core",
    "@sparticuz/chromium",
    "firebase-admin",
  ],
  outputFileTracingIncludes: {
    "/api/lead": ["./node_modules/@sparticuz/chromium/bin/**/*"],
    "/api/pdf/[id]": ["./node_modules/@sparticuz/chromium/bin/**/*"],
  },
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
