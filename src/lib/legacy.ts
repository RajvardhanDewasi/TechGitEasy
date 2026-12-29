// Data shapes retained for reading older IndexedDB records.
export type Revision = "A" | "B";
export interface SourceFile {
  id: string;
  path: string;
  code: string;
  language: string;
  test: boolean;
}
export interface Entity {
  id: string;
  file: string;
  name: string;
  kind: "Function" | "Test" | "Component" | "Route" | "Model" | "Constant" | "File" | "Class";
  line: number;
  end: number;
}
export interface Relation {
  from: string;
  to: string;
  line: number;
  type: "IMPORTS" | "CALLS" | "HANDLED_BY" | "REQUESTS" | "READS_FROM";
  reason: string;
  inferred: boolean;
}
export interface Snapshot {
  revision: Revision;
  files: SourceFile[];
  symbols: Entity[];
  nodes: Entity[];
  links: Relation[];
  diagnostics: { file: string; line: number; reason: string }[];
}
export interface Repository {
  id: string;
  name: string;
  branch: string;
  description: string;
  snapshots: Record<Revision, Snapshot>;
}
export const isFunction = (n: Entity) => ["Function", "Test", "Component"].includes(n.kind);
