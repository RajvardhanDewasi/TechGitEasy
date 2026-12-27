import type { NextConfig } from "next";

import { version } from "./package.json";

const nextConfig: NextConfig = {
  // Keep the repository-owned AGENTS.md unchanged on next dev.
  agentRules: false,
  experimental: { agentUpgrade: false },
  // Inline only public release metadata, never the entire package manifest.
  env: { NEXT_PUBLIC_APP_VERSION: version },
  reactStrictMode: true,
  devIndicators: false,
  poweredByHeader: false,
  // OAuth callbacks carry a short-lived authorization code in the query string.
  logging: { incomingRequests: false },
};
export default nextConfig;
