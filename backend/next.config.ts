import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Config options for backend Next.js API
  serverExternalPackages: ["@prisma/client"],
};

export default nextConfig;
