import { expect, it } from "vitest";
import { cn } from "@/lib/utils";
import { appConfig } from "@/config/app";

it("keeps cloud integrations disabled and decimal limits explicit", () => {
  expect(appConfig.features).toEqual({
    codeQuality: false,
    documentation: false,
    reports: false,
    apiExplorer: true,
    workerDemo: false,
    accounts: false,
    repositoryImport: true,
    ai: false,
  });
  expect(appConfig.limits).toMatchObject({
    compressedBytes: 25000000,
    expandedBytes: 50000000,
    sourceFileBytes: 500000,
    sourceFiles: 500,
    visibleNodes: 300,
    activeJobs: 1,
  });
  expect(appConfig.ai).toEqual({
    requestsPerDay: 5,
    requestsPerMinute: 2,
    inputTokens: 8000,
    outputTokens: 800,
    providerReserve: 0.2,
  });
});
it("merges conditional classes and respects the final spacing override", () => {
  expect(cn("flex px-4", { hidden: false, "font-bold": true }, "px-2")).toBe(
    "flex font-bold px-2",
  );
});
