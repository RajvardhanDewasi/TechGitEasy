import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep the repository-owned AGENTS.md unchanged on next dev.
  agentRules: false,
  experimental: { agentUpgrade: false },
  reactStrictMode: true,
  devIndicators: false,
  poweredByHeader: false,
};
export default nextConfig;
