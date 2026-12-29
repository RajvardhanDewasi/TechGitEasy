export const engine = "5.0.0-ts6.0.3-q11.0-tests12.0-flow14";
export type Mode = "semantic" | "syntax";
export type Identity = { repo: string; snapshot: string; manifest: string; partial: boolean };
export type Input = Identity & { files: { path: string; id: string; code: string }[] };
export type Span = Pick<Identity, "repo" | "snapshot"> & {
  file: string;
  path: string;
  start: number;
  end: number;
  line: number;
  column: number;
  endLine: number;
  endColumn: number;
};
export type Diagnostic = {
  code: string;
  category: "warning" | "error";
  message: string;
  stage: string;
  at?: Span;
};
export type Kind =
  | "Function"
  | "Arrow"
  | "Method"
  | "Constructor"
  | "Class"
  | "Interface"
  | "Type"
  | "Enum"
  | "Variable"
  | "Constant"
  | "Property"
  | "Getter"
  | "Setter"
  | "Namespace"
  | "Parameter";
export type Declaration = {
  id: string;
  logical: string;
  name: string;
  qualified: string;
  kind: Kind;
  parent?: string;
  nameAt?: Span;
  scope: string;
  at: Span;
  exported: boolean;
  default: boolean;
  anonymous: boolean;
  async: boolean;
  generator: boolean;
  modifiers: string[];
  parameters: string[];
  generics: string[];
  returns?: string;
  type?: string;
  docs?: string;
  signature: string;
  metrics?: { complexity: number; nesting: number };
  lines: number;
  roles: string[];
  evidence: string[];
};
export type Status =
  | "internal"
  | "external"
  | "builtin"
  | "missing"
  | "computed"
  | "resolved"
  | "unresolved"
  | "syntax";
export type Site = {
  at: Span;
  kind: string;
  owner?: string;
  target?: string;
  status: Status;
  evidence: string;
  text: string;
  typeOnly?: boolean;
};
export type Binding = Site & {
  specifier?: string;
  path?: string;
  package?: string;
  local?: string;
  imported?: string;
};
export type Call = Site & { args: number; optional: boolean; awaited: boolean };
export type Route = {
  id: string;
  framework: "Express" | "Next App" | "Next Pages";
  method: string;
  path?: string;
  prefix?: string;
  controller: string;
  target?: string;
  middleware: string[];
  middlewareSites?: { at: Span; target?: string }[];
  at: Span;
  evidence: string;
};
export type Records = {
  limited?: boolean;
  observations?: { at: Span; match?: Span; owner?: string }[];
  symbols: Declaration[];
  imports: Binding[];
  exports: Binding[];
  calls: Call[];
  refs: Site[];
  routes: Route[];
  requests: (Site & { method: string; url?: string; matches: string[] })[];
  operations: (Site & { model: string; operation: string; action: string })[];
  diagnostics: Diagnostic[];
  files: {
    path: string;
    id: string;
    size?: { lines: number; bytes: number; comments: number };
    parsed: boolean;
    nodes: Record<string, number>;
    config?: string;
  }[];
};
import type { Graph } from "../graph/build";
export type Result = Records &
  Identity & {
    version: string;
    mode: Mode;
    status: "partial" | "complete" | "syntax-only";
    completed: number;
    duration: number;
    stats: Record<string, number>;
    incremental?: { reason: string; retained: number; invalidated: number };
    graph?: Graph;
    testFiles?: import("./discovery").TestFile[];
    quality?: import("../quality").Quality;
  };
export type Progress = (stage: string, done?: number, total?: number) => void;
export const supported = /\.[cm]?[jt]s$|\.[jt]sx$/i;
export function input(meta: Identity, files: Input["files"]): Input {
  const { repo, snapshot, manifest, partial } = meta;
  return {
    repo,
    snapshot,
    manifest,
    partial,
    files: files
      .filter((f) => supported.test(f.path) || /\.(json|prisma)$/i.test(f.path))
      .map(({ path, id, code }) => ({ path, id, code })),
  };
}
export type Job = Pick<Identity, "repo" | "snapshot"> & { id: string; version: string };
export type Start = Job & {
  baseline?: { scope: string; hashes: [string, string][] };
  type: "START_ANALYSIS";
  input: Input;
  mode: Mode;
};
export type Reply = Job &
  (
    | { type: "ANALYSIS_STARTED" }
    | { type: "ANALYSIS_PROGRESS"; stage: string; done: number; total: number; elapsed: number }
    | { type: "ANALYSIS_COMPLETE"; result: Result }
    | { type: "ANALYSIS_ERROR"; message: string }
  );
