import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep the repository-owned AGENTS.md unchanged on next dev.
  agentRules: false,
  experimental: { agentUpgrade: false },
  reactStrictMode: true,
  devIndicators: false,
  poweredByHeader: false,
  // OAuth callbacks carry a short-lived authorization code in the query string.
  logging: { incomingRequests: false },
};
export default nextConfig;
