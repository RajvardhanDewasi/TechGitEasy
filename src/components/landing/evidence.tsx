import { ArrowRight, ArrowDownRight } from "lucide-react";
import { traceSample } from "./traversal";
import { components, type Id } from "./sample";
import { NodeIcon } from "./dependency-map";

export function ImpactEvidence({ id, testsOnly = false }: { id: Id; testsOnly?: boolean }) {
  const impact = traceSample(id);
  const items = testsOnly ? impact.tests : impact.dependents;
  if (!items.length)
    return <p>No {testsOnly ? "tests" : "dependents"} found in this sample.</p>;
  return (
    <ol className="evidence">
      {items.map((key) => {
        const edge = impact.evidence.get(key)!;
        return (
          <li key={key}>
            <NodeIcon id={key} />
            <div>
              <strong>{components[key].name}</strong>
              <small>
                {edge.inferred ? "Inferred" : edge.to === id ? "Direct" : "Indirect"} · L
                {edge.line}
              </small>
              <p>{edge.reason}</p>
              {edge.to !== id && (
                <span>
                  <ArrowDownRight size={14} /> via {components[edge.to].name}
                </span>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
export function ImpactPath({ changed }: { changed: boolean }) {
  const impact = traceSample("value");
  const path: Id[] = [];
  let current: Id | undefined = "route";
  while (current) {
    path.push(current);
    current = impact.evidence.get(current)?.to;
  }
  return (
    <div className="impact-path" data-changed={changed}>
      {path.reverse().map((id, index) => (
        <span key={id}>
          {index > 0 && <ArrowRight size={17} />}
          <span>
            <NodeIcon id={id} />
            {id === "value" ? "portfolio.ts" : components[id].name}
          </span>
        </span>
      ))}
    </div>
  );
}
