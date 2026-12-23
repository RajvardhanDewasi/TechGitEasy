import { demoHref, type ViewId } from "./routes";
import { A, type Snapshot } from "@/analysis/sample/repository";
export function go(view: ViewId, id: string, s: Snapshot = A, line?: number) {
  const query = new URLSearchParams({ v: s.revision, id });
  if (line) query.set("line", String(line));
  return demoHref(view) + "?" + query;
}
