export const appConfig = {
  name: "TechGitEasy",
  description:
    "Explore how JavaScript and TypeScript files connect with code analysis that runs in your browser.",
  version: process.env.NEXT_PUBLIC_APP_VERSION ?? "dev",

  tagline: ["Understand your codebase.", "Before you change it."],
  brandDescription:
    "Explore repository architecture, trace dependencies and understand the impact of every code change.",

  features: {
    codeQuality: false,
    documentation: false,
    reports: false,
    apiExplorer: true,
    workerDemo: false,
    accounts: false,
    repositoryImport: true,
    ai: false,
  },
  limits: {
    compressedBytes: 25_000_000,
    expandedBytes: 50_000_000,
    sourceFiles: 500,
    sourceFileBytes: 500_000,
    visibleNodes: 300,
    activeJobs: 1,
    archiveEntries: 5000,
    directoryDepth: 50,
    extractionTimeoutMs: 30_000,
  },
  ai: {
    requestsPerDay: 5,
    requestsPerMinute: 2,
    inputTokens: 8000,
    outputTokens: 800,
    providerReserve: 0.2,
  },
} as const;
