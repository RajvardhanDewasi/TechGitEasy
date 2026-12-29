import type { Preview } from "./github";
import type { Project } from "./analyze";
export type Start = { id: string } & (
  | { type: "zip"; file: File }
  | { type: "github"; info: Preview }
  | { type: "cancel" }
  | { type: "search"; query: string; files: { path: string; code: string }[] }
);
export type Hit = { path: string; line: number; text: string };
export type Reply = { id: string } & (
  | { type: "extraction-started" }
  | {
      type: "progress";
      stage: string;
      done: number;
      total: number;
      bytes: number;
      skipped: number;
      elapsed: number;
    }
  | { type: "ready"; project: Project }
  | { type: "error"; message: string }
  | { type: "matches"; hits: Hit[] }
);
