import type { AnalysisResult, DemoFile, DemoFiles } from "@/analysis/demo";

export type AnalysisRequest = { type: "ANALYZE"; jobId: number; files: DemoFiles };
export type AnalysisReply =
  | { type: "RESULT"; jobId: number; result: AnalysisResult }
  | { type: "ERROR"; jobId: number; code: "BAD_REQUEST" | "PARSE_FAILED" };

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
function positive(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}
function file(value: unknown): value is DemoFile {
  return (
    record(value) &&
    typeof value.path === "string" &&
    /^[\w-]+\.ts$/.test(value.path) &&
    typeof value.source === "string" &&
    value.source.length <= 4096
  );
}

export function isRequest(value: unknown): value is AnalysisRequest {
  return (
    record(value) &&
    value.type === "ANALYZE" &&
    positive(value.jobId) &&
    Array.isArray(value.files) &&
    value.files.length === 2 &&
    file(value.files[0]) &&
    file(value.files[1])
  );
}
export function isReply(value: unknown): value is AnalysisReply {
  if (!record(value)) return false;
  if (value.type === "ERROR" && value.code === "BAD_REQUEST" && value.jobId === 0) return true;
  if (!positive(value.jobId)) return false;
  if (value.type === "ERROR")
    return value.code === "BAD_REQUEST" || value.code === "PARSE_FAILED";
  if (value.type !== "RESULT" || !record(value.result)) return false;
  const { declaration, dependency } = value.result;
  return (
    record(declaration) &&
    record(dependency) &&
    typeof declaration.file === "string" &&
    typeof declaration.name === "string" &&
    positive(declaration.line) &&
    typeof dependency.from === "string" &&
    dependency.to === declaration.file &&
    positive(dependency.line) &&
    typeof dependency.specifier === "string"
  );
}

export function handleRequest(
  value: unknown,
  parse: (files: DemoFiles) => AnalysisResult,
): AnalysisReply {
  if (!isRequest(value))
    return {
      type: "ERROR",
      jobId: record(value) && positive(value.jobId) ? value.jobId : 0,
      code: "BAD_REQUEST",
    };
  try {
    return { type: "RESULT", jobId: value.jobId, result: parse(value.files) };
  } catch {
    return { type: "ERROR", jobId: value.jobId, code: "PARSE_FAILED" };
  }
}
