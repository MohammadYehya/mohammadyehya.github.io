import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Logos and clips come from MohammadYehya at run time, so there's nothing to optimise when building
  images: { unoptimized: true },
};

export default nextConfig;
