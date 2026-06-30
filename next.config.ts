import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@sparticuz/chromium-min", "puppeteer-core"],
  outputFileTracingIncludes: {
    "/api/v1/resumes/generate": [
      "./public/fonts/tinos/**/*",
      "./node_modules/@fontsource/tinos/files/**/*",
      "./node_modules/@fontsource/carlito/files/**/*",
      "./node_modules/@fontsource/source-serif-4/files/**/*",
      "./node_modules/@fontsource/source-sans-3/files/**/*",
    ],
  },
};

export default nextConfig;
