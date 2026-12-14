import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  images: {
    formats: ["image/webp"],
    deviceSizes: [360, 430, 640, 768, 1024, 1440, 1920],
    imageSizes: [160, 240, 320, 480],
    qualities: [78, 84, 90],
    minimumCacheTTL: 86400,
  },
};

export default config;
