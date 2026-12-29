import { useState } from "react";
import { BookOpen } from "lucide-react";
import { components, edges, type Id } from "./snapshot";
import { CodeBlock } from "@/components/ui/developer";
export default function EvidenceBrowser() {
  const [id, set] = useState<Id>("documents");
  const [source, read] = useState<Id>();
  const links = edges.filter((e) => e.from === id);
  return (
    <div className="conversation">
      <div>
        <div className="mono-label">Inspect imports</div>
        {(["documents", "trace", "publisher", "inspect"] as const).map((key) => (
          <button
            key={key}
            aria-pressed={key === id}
            onClick={() => {
              set(key);
              read(undefined);
            }}
          >
            {components[key].name}
          </button>
        ))}
      </div>
      <div className="answer" aria-live="polite">
        <p className="question">{components[id].path}</p>
        <p>
          {components[id].kind} · {links.length} selected{" "}
          {links.length === 1 ? "dependency" : "dependencies"}
        </p>
        <div className="citations">
          {links.map((e) => (
            <button
              key={e.to}
              aria-expanded={source === e.to}
              onClick={() => read(source === e.to ? undefined : e.to)}
            >
              <BookOpen size={14} />
              {e.type} · L{e.line} → {components[e.to].name}
            </button>
          ))}
        </div>
        {source && <CodeBlock file={components[source].path} code={components[source].code} />}
        <small>
          Precomputed import locations and export outlines. Search your own repository in the
          local assistant.
        </small>
      </div>
    </div>
  );
}
