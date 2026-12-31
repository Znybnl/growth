import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1"],
  images: {
    qualities: [75, 90],
    // 178 CSS px × 1.75 DPR needs 312px, not the default next step of 384px.
    imageSizes: [32, 48, 64, 96, 128, 256, 320, 384],
  },
  async redirects() {
    return [
      {
        source: "/index",
        destination: "/",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
