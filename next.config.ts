import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Dev logging of server action arguments would print passwords and children's names to the terminal.
  logging: { serverFunctions: false },
  experimental: {
    // Admin uploads (PDF + preview image) go through server actions and proxy.ts.
    serverActions: { bodySizeLimit: "25mb" },
    proxyClientMaxBodySize: "25mb",
  },
  partialPrefetching: true,
  serverExternalPackages: ["@node-rs/argon2", "@resvg/resvg-js", "harfbuzzjs"],
  // Andika font files are read at runtime by the PDF renderer.
  outputFileTracingIncludes: { "/**": ["./src/assets/fonts/**", "./data/hindi/**"] },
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
