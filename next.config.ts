import path from "node:path";
import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";

const repoDir = "Field-Test-Operations-Dashboard.";
const usingPages = process.env.GITHUB_PAGES === "1";
const basePath = usingPages ? `/${repoDir}` : "";
const projectRoot = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  transpilePackages: ["pdfjs-dist"],
  basePath,
  allowedDevOrigins: ["127.0.0.1"],
  experimental: {
    agentUpgrade: "security",
  },
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
    NEXT_PUBLIC_GOOGLE_CLIENT_ID:
      process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID || "",
  },
  turbopack: {
    root: projectRoot,
    resolveAlias: {
      "pdfjs-dist": "pdfjs-dist/build/pdf.mjs",
    },
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

if (process.env.NODE_ENV !== "production") {
  nextConfig.rewrites = async () => [
    { source: "/api/sim-local/:path*", destination: "http://127.0.0.1:43147/api/:path*" },
  ];
}

export default nextConfig;
