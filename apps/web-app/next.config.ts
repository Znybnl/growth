import type { NextConfig } from "next";

const supabaseImagePattern = (() => {
  const value = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!value) return undefined;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return undefined;
    return {
      protocol: url.protocol.slice(0, -1) as "http" | "https",
      hostname: url.hostname,
      ...(url.port ? { port: url.port } : {}),
      pathname: "/storage/v1/object/public/merchant-images/**",
    };
  } catch {
    return undefined;
  }
})();

const cameraPolicy = { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=()" };

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1"],
  serverExternalPackages: ["sharp"],
  images: {
    remotePatterns: supabaseImagePattern ? [supabaseImagePattern] : [],
  },
  outputFileTracingExcludes: {
    // Sharp falls back to this ~9 MB WebAssembly build only when no supported
    // native binary is available. Vercel's Linux x64 runtime uses the native
    // package explicitly included below; keep the fallback out of each trace.
    "/*": ["../../node_modules/@img/sharp-wasm32/**/*"],
  },
  turbopack: {
    // Recharts imports this subpath through victory-vendor. Pinning the
    // resolver to d3-shape's ESM entry avoids a clean-build Turbopack export
    // analysis failure on Vercel (symbolWye is a valid d3-shape export).
    resolveAlias: {
      "victory-vendor/d3-shape": "d3-shape",
      "d3-shape": "d3-shape/src/index.js",
    },
  },
  async rewrites() {
    // Serve only the synthetic screen to the local browser test. The production route still requires a session.
    return { beforeFiles: process.env.NODE_ENV === "development" ? [{
      source: "/caisse/fidelite",
      has: [
        { type: "host", value: "127\\.0\\.0\\.1" },
        { type: "header", key: "x-okado-camera-fixture", value: "true" },
      ],
      destination: "/dev/loyalty-checkout",
    }] : [] };
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=()",
          },
        ],
      },
      {
        source: "/caisse/fidelite",
        headers: [cameraPolicy],
      },
      ...(process.env.NODE_ENV === "development" ? [{
        source: "/dev/loyalty-checkout",
        missing: [
          { type: "query" as const, key: "view", value: "withdrawal" },
          { type: "query" as const, key: "camera", value: "blocked" },
        ],
        headers: [cameraPolicy],
      }] : []),
      {
        source: "/contacts/:path*",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Cache-Control", value: "private, no-store" },
        ],
      },
      {
        source: "/dev/contacts-sql-1091/:path*",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Cache-Control", value: "private, no-store" },
        ],
      },
      {
        source: "/mot-de-passe-oublie",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Cache-Control", value: "private, no-store" },
        ],
      },
      {
        source: "/reinitialiser-mot-de-passe",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Cache-Control", value: "private, no-store" },
        ],
      },
      {
        source: "/campaign/:id/preview-embed",
        headers: [
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'self'",
          },
        ],
      },
      {
        source: "/redeem/:path*",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Cache-Control", value: "private, no-store" },
        ],
      },
      {
        source: "/api/public/redeem/:path*",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Cache-Control", value: "private, no-store" },
        ],
      },
    ];
  },
  outputFileTracingIncludes: {
    "/api/background-library": [
      "./node_modules/sharp/**/*",
      "./node_modules/@img/sharp-linux-x64/**/*",
      "./node_modules/@img/sharp-libvips-linux-x64/**/*",
    ],
    "/api/background-library/[id]": [
      "./node_modules/sharp/**/*",
      "./node_modules/@img/sharp-linux-x64/**/*",
      "./node_modules/@img/sharp-libvips-linux-x64/**/*",
    ],
    "/api/campaigns/[id]/poster": [
      "./node_modules/sharp/**/*",
      "./node_modules/@img/sharp-linux-x64/**/*",
      "./node_modules/@img/sharp-libvips-linux-x64/**/*",
    ],
    "/api/merchant/images": [
      "./node_modules/sharp/**/*",
      "./node_modules/@img/sharp-linux-x64/**/*",
      "./node_modules/@img/sharp-libvips-linux-x64/**/*",
    ],
    "/api/campaigns/setup": [
      "./node_modules/sharp/**/*",
      "./node_modules/@img/sharp-linux-x64/**/*",
      "./node_modules/@img/sharp-libvips-linux-x64/**/*",
    ],
    "/api/campaigns/[id]/poster-settings": [
      "./node_modules/sharp/**/*",
      "./node_modules/@img/sharp-linux-x64/**/*",
      "./node_modules/@img/sharp-libvips-linux-x64/**/*",
    ],
    "/api/admin/merchants/[merchantId]/locations/[locationId]/campaigns/setup": [
      "./node_modules/sharp/**/*",
      "./node_modules/@img/sharp-linux-x64/**/*",
      "./node_modules/@img/sharp-libvips-linux-x64/**/*",
    ],
  },
};

export default nextConfig;
