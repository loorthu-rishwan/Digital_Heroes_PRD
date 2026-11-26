import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ['pdfkit', 'sharp', 'nodemailer'],
  images: {
    remotePatterns: [],
  },
};

export default nextConfig;
