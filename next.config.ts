import type { NextConfig } from "next";

const config: NextConfig = {
  trailingSlash: true,
  poweredByHeader: false,
  // The preview uses local, full-resolution imagery and does not need image transformations.
  images: { unoptimized: true },
};
export default config;
