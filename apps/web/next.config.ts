import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  transpilePackages: ["@nas/database", "@nas/shared", "@nas/storage"],
  serverExternalPackages: ["@prisma/client", "ssh2-sftp-client"],
  experimental: {
    serverActions: {
      bodySizeLimit: "16mb"
    }
  }
};

export default nextConfig;
