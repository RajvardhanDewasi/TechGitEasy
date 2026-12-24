import { version } from "../../package.json";
export const appConfig = {
  name: "TechGitEasy",
  description:
    "Explore how TypeScript files connect with code analysis that runs in your browser.",
  version,
  phase: "4",
  tagline: ["Understand your codebase.", "Before you change it."],
  brandDescription:
    "Explore repository architecture, trace dependencies and understand the impact of every code change.",
  features: { workerDemo: true, accounts: false, repositoryImport: true, ai: false },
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
