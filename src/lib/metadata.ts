import { z } from "zod";
import { isFunction, type Snapshot } from "@/analysis/sample/repository";
export const analysisVersion = "fixture-1";
export const label = z
  .string()
  .refine((s) => !/[\p{Cc}\p{Cf}]/u.test(s))
  .trim()
  .min(1)
  .max(80)
  .regex(/^[\p{L}\p{N}][\p{L}\p{N} ()-]*$/u)
  .refine((s) => !/(password|secret|token|private key|AKIA|[a-zA-Z0-9]{28})/i.test(s));
export function counts(snapshot: Snapshot) {
  return {
    fileCount: snapshot.files.length,
    functionCount: snapshot.symbols.filter(isFunction).length,
    dependencyCount: snapshot.links.length,
    symbolCount: snapshot.symbols.length,
    languages: Object.fromEntries(
      [...new Set(snapshot.files.map((f) => f.language))].map((language) => [
        language,
        snapshot.files.filter((f) => f.language === language).length,
      ]),
    ),
  };
}
export const preferences = z.strictObject({
  appearance: z.enum(["dark", "light", "system"]),
  collapsed: z.boolean(),
  size: z.enum(["12", "14", "16", "18", "20"]),
  wrap: z.boolean(),
  lines: z.boolean(),
  mini: z.boolean(),
  theme: z.enum(["Workspace", "Light", "Dark"]),
  layout: z.enum(["Horizontal", "Vertical"]),
  labels: z.boolean(),
  map: z.boolean(),
  motion: z.boolean(),
  reduce: z.boolean(),
  dense: z.boolean(),
});
export const revision = z.enum(["A", "B"]);
export const approval = z.strictObject({ approved: z.literal(true), revision });
export const create = approval.extend({ name: label });
export const change = z.union([
  z.strictObject({ name: label, approved: z.literal(true) }),
  z.strictObject({ open: z.literal(true) }),
]);
export const identifier = z.string().regex(/^[a-z0-9_-]{1,128}$/i);
export const publicImport = z.strictObject({
  approved: z.literal(true),
  name: label,
  url: z
    .string()
    .regex(/^https:\/\/github\.com\/[a-z0-9-]{1,39}\/[a-z0-9_.-]{1,100}$/i)
    .refine((s) => !s.includes("..") && !s.endsWith("/.")),
  commit: z.string().regex(/^[0-9a-f]{40}$/),
  hash: z.string().regex(/^[0-9a-f]{64}$/),
  fileCount: z.int().min(1).max(500),
  languages: z.partialRecord(
    z.enum([
      "JavaScript",
      "TypeScript",
      "JSX",
      "TSX",
      "Markdown",
      "HTML",
      "JSON",
      "Prisma",
      "SQL",
      "CSS",
      "SCSS",
      "YAML",
      "Text",
      "Python",
      "C",
      "C++",
      "Java",
      "PHP",
      "Dart",
      "Rust",
      "Go",
      "Dockerfile",
      "Svelte",
      "Vue",
    ]),
    z.int().positive().max(500),
  ),
});
export const summary = z.object({
  hash: z.string().regex(/^[a-f0-9]{64}$/),
  analysisVersion: z.string(),
  fileCount: z.int(),
  dependencyCount: z.int(),
  functionCount: z.int(),
  summary: z.object({ symbolCount: z.int() }),
  revision: revision.nullable(),
});
export const cloudRow = z.object({
  id: identifier,
  name: label,
  source: z.literal("SAMPLE"),
  lastOpenedAt: z.iso.datetime().nullable(),
  snapshots: summary.array(),
});
export type CloudRow = z.infer<typeof cloudRow>;
