import Link from "next/link";
import { entity, fileOf, type Relation, type Snapshot } from "@/analysis/sample/repository";
import { site, trace } from "@/analysis/sample/paths";
import { go } from "./links";
export type ToolProps = { s: Snapshot; id: string; line: number; compare: boolean };
export function download(name: string, content: string) {
  const url = URL.createObjectURL(
    new Blob([content], {
      type: name.endsWith(".json") ? "application/json" : "text/markdown;charset=utf-8",
    }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "papertrade-" + name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function Citation({ s, id, line }: { s: Snapshot; id: string; line?: number }) {
  const n = entity(s, id);
  return (
    <Link className="jump" href={go("code", id, s, line)}>
      <code>
        {fileOf(s, id).path}:{line ?? n.line}
      </code>
    </Link>
  );
}
export function Evidence({ s, edges }: { s: Snapshot; edges: Relation[] }) {
  return (
    <div>
      {edges.map((e) => (
        <div key={e.from + e.to + e.line} className="evidence">
          <strong>
            {entity(s, e.from).name} → {entity(s, e.to).name}
          </strong>
          <p>
            {e.type} · {e.inferred ? "Inferred" : "Resolved"} · {e.reason}
          </p>
          <Link className="jump" href={go("code", e.from, s, e.line)}>
            {site(s, e)}
          </Link>
        </div>
      ))}
    </div>
  );
}
export function Related({ s, id }: { s: Snapshot; id: string }) {
  const tests = trace(s.links, id).filter((h) => fileOf(s, h.id).test);
  return (
    <div>
      <h3>Related tests</h3>
      {tests.length ? (
        tests.map((h) => (
          <div key={h.id}>
            <Citation s={s} id={h.id} line={h.path[0]?.line} />
          </div>
        ))
      ) : (
        <p>No incoming test path.</p>
      )}
    </div>
  );
}
export function Diagnostics({ s }: { s: Snapshot }) {
  return (
    <details>
      <summary>{s.diagnostics.length} unresolved sites · repository</summary>
      {s.diagnostics.map((d) => (
        <p key={d.line}>
          <Citation s={s} id={d.file} line={d.line} /> · {d.reason}
        </p>
      ))}
    </details>
  );
}
