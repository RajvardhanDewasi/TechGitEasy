import { useState } from "react";
import Link from "next/link";
import { SearchInput, Select } from "@/components/ui/fields";
import { entity, fileOf } from "@/analysis/sample/repository";
import { cycles, trace } from "@/analysis/sample/paths";
import { go } from "./links";
import { Diagnostics, Evidence, Citation, type ToolProps } from "./tools";
export default function Dependencies({ id, s }: ToolProps) {
  const [q, search] = useState(""),
    [incoming, direction] = useState(true),
    [type, filter] = useState("All relationships"),
    [target, pick] = useState("");
  const selected = entity(s, id);
  const files = selected.kind === "File";
  const nodes = files ? s.nodes.filter((n) => n.kind === "File") : s.symbols;
  const shown = nodes.filter((n) =>
    (n.name + " " + fileOf(s, n.id).path).toLowerCase().includes(q.toLowerCase()),
  );
  const edges = s.links.filter((e) => files === (e.type === "IMPORTS"));
  const filtered = edges.some((item) => item.type === type);
  const hits = trace(filtered ? edges.filter((e) => e.type === type) : edges, id, incoming);
  const choice = hits.find((h) => h.id === target) ?? hits[0];
  return (
    <div className="browser-grid">
      <section className="box stack">
        <div className="seg">
          {["Modules", "Symbols"].map((t, i) => (
            <Link
              key={t}
              className="pill"
              aria-current={files === (i === 0) ? "page" : undefined}
              href={go(
                "dependencies",
                i === 0 ? selected.file : s.symbols.find((n) => n.file === selected.file)!.id,
                s,
              )}
            >
              {t}
            </Link>
          ))}
        </div>
        <SearchInput
          placeholder="Search modules…"
          aria-label="Search modules"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <div>
          {shown.map((n) => (
            <Link
              className="row"
              key={n.id}
              aria-current={id === n.id ? "page" : undefined}
              href={go("dependencies", n.id, s)}
            >
              {n.name}
            </Link>
          ))}
          {!shown.length && <p>No matches.</p>}
        </div>
      </section>
      <section className="stack">
        <div className="box stack">
          <h2>
            {selected.name} · {s.revision}
          </h2>
          <div className="bar">
            <Citation s={s} id={id} />
            <Link className="pill" href={go("architecture", id, s)}>
              Open architecture
            </Link>
          </div>
          <div className="bar">
            <div className="seg">
              {["Incoming", "Outgoing"].map((t, i) => (
                <button
                  key={t}
                  aria-pressed={incoming === (i === 0)}
                  onClick={() => direction(!i)}
                >
                  {t}
                </button>
              ))}
            </div>
            <Select
              aria-label="Relationship type"
              value={filtered ? type : "All relationships"}
              onChange={(e) => filter(e.target.value)}
            >
              {["All relationships", ...new Set(edges.map((e) => e.type))].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </Select>
          </div>
          {choice ? (
            <>
              <label>
                Trace a path
                <Select
                  aria-label="Path endpoint"
                  value={choice.id}
                  onChange={(e) => pick(e.target.value)}
                >
                  {hits.map((h) => (
                    <option key={h.id} value={h.id}>
                      {entity(s, h.id).name}
                    </option>
                  ))}
                </Select>
              </label>
              <div className="bar">
                {[choice.path[0]!.from, ...choice.path.map((e) => e.to)].map((x, i) => (
                  <span key={x}>
                    {i > 0 ? " → " : ""}
                    <Link className="pill" href={go("dependencies", x, s)}>
                      {entity(s, x).name}
                    </Link>
                  </span>
                ))}
              </div>
              <Evidence edges={choice.path} s={s} />
              <div>
                {hits.map((h) => (
                  <button
                    key={h.id}
                    className="row"
                    aria-pressed={choice === h}
                    onClick={() => pick(h.id)}
                  >
                    {entity(s, h.id).name}
                    <span>
                      {h.inferred ? "Inferred" : "Resolved"} ·{" "}
                      {h.path.length === 1 ? "Direct" : "Indirect"} · Depth {h.path.length}
                    </span>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <p>No matching path. Try the other direction or clear the filter.</p>
          )}
        </div>
        <div className="box">
          <h2>Import cycles</h2>
          {cycles(s).map((group) => (
            <div key={group[0]} className="bar my-3">
              {group.map((x, i) => (
                <span key={x}>
                  {i > 0 ? " ↔ " : ""}
                  <Link className="jump" href={go("dependencies", x, s)}>
                    {entity(s, x).name}
                  </Link>
                </span>
              ))}
            </div>
          ))}
          <p>
            External packages · No explicit package imports. Vitest, Express and Prisma are
            ambient examples.
          </p>
          <Diagnostics s={s} />
        </div>
      </section>
    </div>
  );
}
