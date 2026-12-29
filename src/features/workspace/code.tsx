import dynamic from "next/dynamic";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { Folder, PanelLeft, PanelRight, X } from "lucide-react";
import { CopyButton, FileIcon } from "@/components/ui/developer";
import { SearchInput, Input } from "@/components/ui/fields";
import { entity, fileOf, imports, type Snapshot } from "@/analysis/sample/repository";
import { go } from "./links";
import { Citation, Related, Evidence, type ToolProps } from "./tools";
import { useOptions } from "./options";
const Monaco = dynamic(() => import("./monaco"), {
  ssr: false,
  loading: () => <p className="p-4">Loading local editor…</p>,
});
const media = "(max-width: 760px)";
function subscribe(update: () => void) {
  const m = window.matchMedia(media);
  m.addEventListener("change", update);
  return () => m.removeEventListener("change", update);
}
function Splitter({
  side,
  width,
  resize,
}: {
  side: string;
  width: number;
  resize: (n: number) => void;
}) {
  return (
    <input
      aria-label={"Resize " + side}
      className="splitter"
      type="range"
      min={175}
      max={375}
      value={width}
      onChange={(e) => resize(Number(e.target.value))}
      onDoubleClick={() => resize(side === "files" ? 220 : 265)}
      onPointerDown={(e) => {
        e.preventDefault();
        const origin = e.clientX;
        const drag = (event: PointerEvent) =>
          resize(
            Math.min(
              375,
              Math.max(175, width + (event.clientX - origin) * (side === "files" ? 1 : -1)),
            ),
          );
        const stop = () => {
          window.removeEventListener("pointermove", drag);
          window.removeEventListener("pointerup", stop);
          window.removeEventListener("pointercancel", stop);
        };
        window.addEventListener("pointermove", drag);
        window.addEventListener("pointerup", stop);
        window.addEventListener("pointercancel", stop);
      }}
    />
  );
}
function Tree({
  s,
  current,
  open,
}: {
  s: Snapshot;
  current: string;
  open: (x: string, line?: number) => void;
}) {
  const [q, search] = useState(""),
    [closed, toggle] = useState<string[]>([]);
  const folders = Array.from(
    new Set(s.files.map((f) => f.path.split("/").slice(0, -1).join("/"))),
  );
  const shown = s.files.filter((f) =>
    (f.path + " " + f.code).toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <div className="pane">
      <SearchInput
        aria-label="Search sample files"
        placeholder="Files or source…"
        value={q}
        onChange={(e) => {
          search(e.target.value);
          toggle([]);
        }}
      />
      <div className="row">
        <h3>Explorer</h3>
        <button
          className="jump"
          onClick={() => toggle(closed.length === folders.length ? [] : folders)}
        >
          {closed.length === folders.length ? "Expand all" : "Collapse all"}
        </button>
      </div>
      {folders.map((dir) => {
        const subset = shown.filter((f) => f.path.startsWith(dir + "/"));
        const expanded = !closed.includes(dir);
        return subset.length ? (
          <div key={dir}>
            <button
              className="bar py-2"
              aria-expanded={expanded}
              onClick={() =>
                toggle(expanded ? [...closed, dir] : closed.filter((x) => x !== dir))
              }
            >
              <Folder size={15} />
              {dir}
            </button>
            {expanded &&
              subset.map((f) => (
                <div key={f.id}>
                  <button
                    className="file-row"
                    aria-pressed={f.id === current}
                    onClick={() => open(f.id)}
                  >
                    <FileIcon path={f.path} />
                    {entity(s, f.id).name}
                  </button>
                  {q &&
                    f.code.split("\n").map((l, i) =>
                      l.toLowerCase().includes(q.toLowerCase()) ? (
                        <button className="row" key={i} onClick={() => open(f.id, i + 1)}>
                          <code>
                            {i + 1} {l}
                          </code>
                        </button>
                      ) : null,
                    )}
                </div>
              ))}
          </div>
        ) : null;
      })}
      {!shown.length && <p>No matches.</p>}
    </div>
  );
}
export default function Code({ s, id, line }: ToolProps) {
  const opts = useOptions();
  const mobile = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(media).matches,
    () => true,
  );
  const [left, leftWidth] = useState(220),
    [right, rightWidth] = useState(265);
  const [tree, showTree] = useState(true),
    [details, inspect] = useState(true),
    [pane, show] = useState("source"),
    [plain, toggle] = useState(false);
  const file = fileOf(s, id);
  const [historyTabs, tabs] = useState<string[]>([]);
  const openTabs = Array.from(new Set([...historyTabs, file.id])).filter((x) =>
    s.files.some((f) => f.id === x),
  );
  const symbols = s.symbols.filter((x) => x.file === file.id);
  const selected = symbols.find((x) => line >= x.line && line <= x.end)?.id ?? file.id;
  const files = mobile ? pane === "files" : tree,
    info = mobile ? pane === "info" : details;
  function open(x: string, at?: number) {
    tabs(openTabs);
    show("source");
    window.history.pushState(null, "", go("code", x, s, at));
  }
  function close(x: string) {
    const next = openTabs.filter((y) => x !== y);
    tabs(next);
    if (file.id === x && next.length)
      window.history.replaceState(null, "", go("code", next.at(-1)!, s));
  }
  const lines = file.code.split("\n");
  return (
    <div className="code-space">
      <div className="bar toolstrip">
        <button
          className="pill"
          aria-pressed={files}
          onClick={() => (mobile ? show(files ? "source" : "files") : showTree(!tree))}
        >
          <PanelLeft size={15} />
          Files
        </button>
        <button
          className="pill"
          aria-pressed={info}
          onClick={() => (mobile ? show(info ? "source" : "info") : inspect(!details))}
        >
          Inspector
          <PanelRight size={15} />
        </button>
        <Link className="jump" href={go("architecture", selected, s)}>
          Architecture
        </Link>
        <Link className="pill" href={go("impact", selected, s)}>
          Analyze impact
        </Link>
      </div>
      <div
        className="ide"
        style={{
          gridTemplateColumns: mobile
            ? "minmax(0,1fr)"
            : (tree ? "min(" + left + "px,27%) 5px " : "") +
              "minmax(0,1fr)" +
              (details ? " 5px min(" + right + "px,31%)" : ""),
        }}
      >
        {files && <Tree s={s} current={file.id} open={open} />}
        {!mobile && tree && <Splitter side="files" width={left} resize={leftWidth} />}
        {(!mobile || pane === "source") && (
          <section data-tour="source" className="editor-panel">
            <div className="file-tabs">
              {openTabs.map((x) => (
                <div key={x} data-active={x === file.id}>
                  <button aria-pressed={x === file.id} onClick={() => open(x)}>
                    <FileIcon path={x} />
                    {entity(s, x).name}
                  </button>
                  {openTabs.length > 1 && (
                    <button aria-label={"Close " + entity(s, x).name} onClick={() => close(x)}>
                      <X size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <div className="bar px-3 py-2">
              <code>
                {s.revision} / {file.path.replaceAll("/", " / ")}
              </code>
              <CopyButton label="Copy source" value={file.code} />
            </div>
            {mobile || plain ? (
              <pre
                className="source-lines"
                style={{
                  whiteSpace: opts.wrap ? "pre-wrap" : "pre",
                  fontSize: opts.size + "px",
                }}
              >
                {lines.map((l, i) => (
                  <span key={i} className={i + 1 === line ? "line-focus" : ""}>
                    {opts.lines && i + 1 + "   "}
                    {l + "\n"}
                  </span>
                ))}
              </pre>
            ) : (
              <Monaco code={file.code} line={line} />
            )}
            <div className="bar toolstrip">
              <label className="bar">
                Line
                <Input
                  key={line}
                  aria-label="Go to line"
                  style={{ width: 76 }}
                  type="number"
                  min="1"
                  max={lines.length}
                  defaultValue={line}
                  onKeyDown={(e) => {
                    if (
                      e.key === "Enter" &&
                      e.currentTarget.value &&
                      e.currentTarget.checkValidity()
                    )
                      open(file.id, Number(e.currentTarget.value));
                  }}
                />
              </label>
              of {lines.length} · Read only
              {!mobile && (
                <button className="jump" onClick={() => toggle(!plain)}>
                  {plain ? "Monaco" : "Plain text"}
                </button>
              )}
            </div>
          </section>
        )}
        {!mobile && details && <Splitter side="inspector" width={right} resize={rightWidth} />}
        {info && (
          <aside className="pane stack">
            <h2>File outline</h2>
            <p>
              {file.language} · {lines.length} lines ·{" "}
              {symbols.filter((x) => x.kind === "Class").length} classes
            </p>
            <div>
              {symbols.map((n) => (
                <button
                  className="row"
                  key={n.id}
                  aria-pressed={n.id === selected}
                  onClick={() => open(n.id)}
                >
                  {n.name}
                  <small>
                    {n.kind} · L{n.line}
                  </small>
                </button>
              ))}
            </div>
            <div>
              <h3>Exports</h3>
              <p>
                {lines
                  .filter((l) => l.startsWith("export "))
                  .map((l) => l.match(/(?:function|const|type) (\w+)/)?.[1])
                  .join(", ") || "None"}
              </p>
            </div>
            <div>
              <h3>Imports</h3>
              {imports(s)
                .filter((e) => e.from === file.id)
                .map((e) => (
                  <div key={e.to}>
                    <Citation s={s} id={e.to} />
                  </div>
                ))}
              {!lines.some((l) => l.startsWith("import")) && <p>None</p>}
              {s.diagnostics
                .filter((d) => d.file === file.id)
                .map((d) => (
                  <p key={d.line}>
                    {d.reason} · L{d.line}
                  </p>
                ))}
            </div>
            <Related s={s} id={selected} />
            <div>
              <h3>Dependencies and callers</h3>
              <Evidence
                s={s}
                edges={s.links.filter((e) => e.to === selected || e.from === selected)}
              />
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
