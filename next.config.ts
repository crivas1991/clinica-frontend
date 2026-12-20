import type { NextConfig } from "next";

const isProduction = process.env.NODE_ENV === "production";

/**
 * Static security headers (AGENTS.md, rule 7). The Content-Security-Policy is set per request in
 * src/proxy.ts because it carries a fresh nonce.
 */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  ...(isProduction
    ? [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }]
    : []),
];

const nextConfig: NextConfig = {
  // Self-contained server for the Docker image.
  output: "standalone",
  // Do not advertise the framework.
  poweredByHeader: false,
  // Source maps stay off in production builds (default; never enable for the browser).
  productionBrowserSourceMaps: false,

  // Cache Components / Partial Prerendering are OFF on purpose: a nonce-based CSP needs every page
  // rendered per request, and every page here is private and shows patient data.
  cacheComponents: false,

  // `next dev` only: besides "localhost", let the page load its dev scripts when opened as
  // 127.0.0.1 (otherwise it renders but never becomes interactive). Ignored by production builds.
  allowedDevOrigins: ["127.0.0.1"],

  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },

  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
