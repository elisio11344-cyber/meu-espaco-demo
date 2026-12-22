import type { NextConfig } from "next";

const isGitHubPages = process.env.GITHUB_PAGES === "true";

const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Permissions-Policy", value: "camera=(), geolocation=(), microphone=(self)" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
];

const nextConfig: NextConfig = {
  // Keep the app build isolated from stale Next.js artifacts left by older dev servers.
  distDir: process.env.NEXT_DIST_DIR ?? ".next-foco",
  poweredByHeader: false,
  reactStrictMode: true,
  ...(!isGitHubPages ? {
    async headers() {
      return [{ source: "/:path*", headers: securityHeaders }];
    },
  } : {}),
  ...(isGitHubPages ? {
    output: "export" as const,
    basePath: "/meu-espaco-demo",
    assetPrefix: "/meu-espaco-demo",
    trailingSlash: true,
    images: { unoptimized: true },
    typescript: { tsconfigPath: "tsconfig.pages.json" },
  } : {}),
};

export default nextConfig;
