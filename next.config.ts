import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  typedRoutes: true,
  reactStrictMode: true,
  env: {
    NEXT_PUBLIC_TURN_URL:
      process.env.NEXT_PUBLIC_TURN_URL ?? process.env.TURN_URL ?? "",
    NEXT_PUBLIC_TURN_USERNAME:
      process.env.NEXT_PUBLIC_TURN_USERNAME ?? process.env.TURN_USERNAME ?? "",
    NEXT_PUBLIC_TURN_CREDENTIAL:
      process.env.NEXT_PUBLIC_TURN_CREDENTIAL ?? process.env.TURN_CREDENTIAL ?? "",
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**" },
      { protocol: "http", hostname: "localhost" },
    ],
  },
  experimental: {
    middlewareClientMaxBodySize: "55mb",
    serverActions: {
      bodySizeLimit: "55mb",
    },
  },
  async headers() {
    const isProd = process.env.NODE_ENV === "production";
    const hsts =
      isProd && process.env.ENABLE_HSTS === "true"
        ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }]
        : [];
    const csp = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data:",
      "connect-src 'self' ws: wss: http: https:",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; ");
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "geolocation=(), microphone=(self), camera=(self)" },
          ...(isProd ? [{ key: "Content-Security-Policy", value: csp }] : []),
          ...hsts,
        ],
      },
    ];
  },
};

export default nextConfig;
