import type { NextConfig } from "next";

const isGithubPages = process.env.GITHUB_PAGES === "true";
const isNetlify = process.env.NETLIFY === "true";
const isStaticExport = isGithubPages || isNetlify;
const basePath = isGithubPages ? "/healthy-foods/owner" : isNetlify ? "/owner" : "";

const nextConfig: NextConfig = {
  ...(isStaticExport ? { output: "export", trailingSlash: true } : {}),
  basePath,
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
  },
  images: {
    formats: ["image/avif", "image/webp"],
    unoptimized: true,
  },
  ...(!isStaticExport
    ? {
        async headers() {
          return [
            {
              source: "/(.*)",
              headers: [
                { key: "X-Content-Type-Options", value: "nosniff" },
                { key: "X-Frame-Options", value: "SAMEORIGIN" },
                {
                  key: "Referrer-Policy",
                  value: "strict-origin-when-cross-origin",
                },
              ],
            },
          ];
        },
      }
    : {}),
};

export default nextConfig;
