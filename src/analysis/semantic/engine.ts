import { discover } from "./discovery";
import { prepare } from "./host";
import { extract } from "./declarations";
import { link } from "./references";
import { detect } from "./frameworks";
import {
  engine,
  type Input,
  type Mode,
  type Progress,
  type Result,
  type Records,
  supported,
} from "./model";
export function analyze(
  input: Input,
  mode: Mode = "semantic",
  progress: Progress = () => {},
  reuse?: import("./incremental").Reuse,
): Result {
  const start = performance.now();
  const out: Records = {
    symbols: [],
    refs: [],
    imports: [],
    exports: [],
    calls: [],
    routes: [],
    requests: [],
    operations: [],
    diagnostics: [],
    files: [],
  };
  const units = input.files.reduce((n, f) => n + f.code.length, 0);
  if (units > 12000000 || input.files.length > 500) throw new RangeError("Reduce input");
  if (mode === "semantic" && units > 4000000) {
    mode = "syntax";
    out.diagnostics.push({
      category: "warning",
      code: "LIMIT",
      stage: "Preparation",
      message: "Over 4 million characters. Syntax only.",
    });
  }
  const host = prepare(input, mode === "semantic", progress, out.diagnostics, reuse?.trees);
  const ctx = link(extract(host, out, progress, reuse?.declarations), progress);
  progress("Detecting supported frameworks");
  detect(ctx);
  progress("Discovering test registrations");
  const testFiles = discover(ctx);
  const { repo, snapshot, manifest, partial } = input;
  const { files, symbols, imports, calls, routes, operations } = out;
  const count = (...kinds: string[]) => symbols.filter((s) => kinds.includes(s.kind)).length;
  const roles = (role: string) => symbols.filter((s) => s.roles.includes(role)).length;
  const bad = files.filter((f) => !f.parsed).length;
  const stats = {
    "Supported files": input.files.filter((f) => supported.test(f.path)).length,
    "Parsed files": files.length,
    "Clean parses": files.length - bad,
    "Parsing diagnostics (files)": bad,
    Symbols: symbols.length,
    Functions: count("Function", "Arrow"),
    Classes: count("Class"),
    Methods: count("Method", "Getter", "Setter"),
    Interfaces: count("Interface"),
    "Type aliases": count("Type"),
    "React components": roles("React component"),
    Hooks: roles("Hook"),
    "Internal imports": imports.filter((b) => b.path).length,
    "External imports": imports.filter((b) => b.status === "external").length,
    "Exported symbols": symbols.filter((s) => s.exported).length,
    "Resolved calls": calls.filter((c) => c.target).length,
    "Unresolved calls": calls.filter((c) => !c.target).length,
    "API routes": routes.length,
    "Database candidates": operations.length,
  };
  return {
    ...out,
    testFiles,
    repo,
    snapshot,
    manifest,
    partial,
    stats,
    version: engine,
    mode,
    status:
      mode === "syntax"
        ? "syntax-only"
        : partial ||
            bad ||
            out.diagnostics.some((d) => d.code === "missing" || d.code === "PARSE")
          ? "partial"
          : "complete",
    completed: Date.now(),
    duration: Math.round(performance.now() - start),
  };
}
