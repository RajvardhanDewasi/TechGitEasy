import { useState, useRef, useEffect, useMemo } from "react";
import { z } from "zod";
import { compose, templates, sections, type Book, type Input } from "@/analysis/documents";
import { clean, html } from "@/analysis/doc-text";
import type { Request, Reply } from "@/workers/documents.worker";
import type { Span } from "@/analysis/semantic/model";
import { useAccount } from "@/features/account";
import { CopyButton } from "@/components/ui/developer";
import { Rows } from "./semantic";
import { device } from "./device";

const history = z
  .array(
    z.object({
      title: z.string().refine((x) => Object.hasOwn(templates, x)),
      md: z.string().max(1000000),
      time: z.number(),
      order: z
        .array(
          z
            .int()
            .min(0)
            .max(sections.length - 1),
        )
        .max(sections.length),
    }),
  )
  .max(10);
function download(name: string, blob: Blob) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export default function Publisher({
  input,
  saved,
  close,
  go,
}: {
  input: Input;
  saved: boolean;
  close: () => void;
  go: (s: Span) => void;
}) {
  const { scope } = useAccount(),
    { r, impact } = input;
  const dialog = useRef<HTMLDialogElement>(null),
    frame = useRef<HTMLIFrameElement>(null),
    job = useRef<Worker | null>(null);
  const [book, show] = useState<Book>(),
    [title, select] = useState(impact ? "Consolidated technical report" : "README.md"),
    [order, arrange] = useState(templates[title]!),
    [md, write] = useState(""),
    [dirty, mark] = useState(false),
    [status, say] = useState(""),
    [busy, wait] = useState(false),
    [chart, pick] = useState(0),
    [embed, include] = useState(false),
    [entries, list] = useState<z.infer<typeof history>>([]),
    [node, target] = useState(-1),
    [q, search] = useState("");
  const safe = clean(md);
  const page = useMemo(
    () => html(safe, embed && book ? book.charts.map((x) => x.svg) : []),
    [safe, embed, book],
  );
  const allow = () => !dirty || window.confirm("Discard unsaved Markdown edits?");
  function reset(data: Book, name: string, ids: number[]) {
    select(name);
    arrange(ids);
    write(compose(data, name, ids));
    mark(false);
  }
  function start(data: Request) {
    job.current?.terminate();
    const worker = new Worker(new URL("../../workers/documents.worker.ts", import.meta.url), {
      type: "module",
    });
    job.current = worker;
    wait(true);
    say("Working locally…");
    function end() {
      worker.terminate();
      job.current = null;
      wait(false);
    }
    const fail = () => {
      if (worker !== job.current) return;
      end();
      say("Could not prepare the document. Try a smaller snapshot.");
    };
    worker.onerror = fail;
    worker.onmessage = ({ data: m }: MessageEvent<Reply>) => {
      if (worker !== job.current) return;
      if (m.kind === "error") {
        fail();
        return;
      }
      end();
      if (m.kind === "book") {
        show(m.book);
        reset(m.book, title, order);
        say("Generated locally.");
      } else {
        download(m.name, m.blob);
        say("Prepared " + m.name);
      }
    };
    worker.postMessage(data);
  }
  useEffect(() => {
    dialog.current?.showModal();
    let live = true;
    if (saved)
      void device(scope)
        .then((db) => db.readDocuments(r.repo, r.snapshot))
        .then((raw) => {
          if (live) list(history.parse(raw));
        })
        .catch(() => {
          if (live) say("Local history unavailable.");
        });
    return () => {
      live = false;
      job.current?.terminate();
    };
  }, [saved, scope, r]);
  useEffect(() => {
    if (!dirty) return;
    function before(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener("beforeunload", before);
    return () => window.removeEventListener("beforeunload", before);
  }, [dirty]);
  async function save(erase = false) {
    if (erase && !confirm("Erase this snapshot’s document history?")) return;
    const next = erase
      ? []
      : [{ title, md: safe, time: Date.now(), order }, ...entries].slice(0, 10);
    try {
      if (saved) await (await device(scope)).writeDocuments(r, next);
      list(next);
      if (!erase) {
        write(safe);
        mark(false);
      }
      say(
        erase
          ? "History cleared."
          : saved
            ? "Saved on this device."
            : "Saved until closing this window.",
      );
    } catch {
      say("Save failed. Download a local copy.");
    }
  }
  const diagram = book?.charts[chart];
  const candidates = useMemo(
    () =>
      r
        .graph!.nodes.map((n, i) => ({ n, i }))
        .filter(({ n }) => (n.at.path + " " + n.label).toLowerCase().includes(q.toLowerCase()))
        .slice(0, 150),
    [q, r],
  );
  function leave() {
    if (allow()) close();
  }
  return (
    <dialog
      aria-label="Documentation workspace"
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        leave();
      }}
      className="m-auto h-[94vh] max-h-[94vh] w-[96vw] max-w-[1550px] overflow-auto bg-transparent text-inherit backdrop:bg-black/60"
    >
      <section className="box stack min-h-full min-w-0">
        <div className="bar spread">
          <h2>Documentation & reports</h2>
          <button className="pill" onClick={leave}>
            Close documents
          </button>
        </div>
        <p className="break-all">
          {r.snapshot} · Local only · Review sensitive paths and identifiers before sharing.
        </p>
        <div className="bar">
          <label>
            Document type{" "}
            <select
              className="pill max-w-full"
              disabled={busy}
              value={title}
              onChange={(e) => {
                const name = e.target.value;
                if (!allow()) return;
                if (book) reset(book, name, templates[name]!);
                else {
                  select(name);
                  arrange(templates[name]!);
                }
              }}
            >
              {Object.keys(templates).map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          {impact ? (
            <strong>Using selected impact analysis</strong>
          ) : (
            <>
              <input
                className="pill"
                aria-label="Find documentation target"
                placeholder="Find file or symbol"
                value={q}
                onChange={(e) => {
                  search(e.target.value);
                  target(-1);
                }}
              />
              <select
                className="pill max-w-full"
                aria-label="Documentation impact target"
                value={node}
                onChange={(e) => target(Number(e.target.value))}
              >
                <option value={-1}>No hypothetical change</option>
                {candidates.map(({ n, i }) => (
                  <option key={i} value={i}>
                    {n.label} · {n.kind} · {n.at.path}:{n.at.line}
                  </option>
                ))}
              </select>
            </>
          )}
          <button
            className="pill"
            disabled={busy}
            onClick={() => {
              if (allow())
                start({
                  kind: "generate",
                  input: { ...input, node: node < 0 ? undefined : node },
                });
            }}
          >
            {book ? "Regenerate" : "Generate locally"}
          </button>
          {busy && (
            <button
              className="pill"
              onClick={() => {
                job.current?.terminate();
                job.current = null;
                wait(false);
                say("Cancelled.");
              }}
            >
              Cancel
            </button>
          )}
        </div>
        <p role="status">
          {status} {dirty ? "Unsaved edits." : ""}{" "}
          {md !== safe ? "Sensitive or unsupported content replaced in output." : ""}
        </p>
        {!book && (
          <p>
            Choose an impact target for component-specific recommendations. For two revisions
            open documents from a completed snapshot comparison.
          </p>
        )}
        <details>
          <summary>
            History · {entries.length} {saved ? "on this device" : "in memory"}
          </summary>
          {entries.map((e, i) => (
            <button
              className="pill"
              disabled={!book || busy}
              key={i}
              onClick={() => {
                if (allow()) {
                  select(e.title);
                  arrange(e.order);
                  say(
                    "Restored Markdown. Diagrams and source links reflect the current generation.",
                  );
                  write(e.md);
                  mark(false);
                }
              }}
            >
              {e.title} · {new Date(e.time).toLocaleString()}
            </button>
          ))}
          {!!entries.length && (
            <button className="pill" onClick={() => save(true)}>
              Clear document history
            </button>
          )}
        </details>
        {book && diagram && (
          <>
            <details>
              <summary>Sections and order · {order.length}</summary>
              {[...order, ...sections.map((_, i) => i).filter((i) => !order.includes(i))].map(
                (id, i) => {
                  const enabled = order.includes(id);
                  function change(next: number[]) {
                    if (book && allow()) reset(book, title, next);
                  }
                  return (
                    <div className="bar" key={id}>
                      <label>
                        <input
                          type="checkbox"
                          disabled={busy}
                          checked={enabled}
                          onChange={() =>
                            change(enabled ? order.filter((x) => x !== id) : [...order, id])
                          }
                        />{" "}
                        {sections[id]}
                      </label>
                      {enabled &&
                        [-1, 1].map((delta) => (
                          <button
                            className="pill"
                            key={delta}
                            disabled={busy || i + delta < 0 || i + delta >= order.length}
                            aria-label={"Move " + sections[id] + (delta < 0 ? " up" : " down")}
                            onClick={() => {
                              const next = [...order];
                              next.splice(i, 1);
                              next.splice(i + delta, 0, id);
                              change(next);
                            }}
                          >
                            {delta < 0 ? "↑" : "↓"}
                          </button>
                        ))}
                    </div>
                  );
                },
              )}
            </details>
            <div className="bar">
              <CopyButton value={safe} label="Copy Markdown" />
              {["Markdown", "HTML", "JSON", "ZIP"].map((format) => (
                <button
                  className="pill"
                  key={format}
                  disabled={busy}
                  onClick={() =>
                    start({
                      kind: "export",
                      format,
                      title,
                      md: safe,
                      charts: format === "ZIP" || embed ? book.charts : [],
                      header: book.header,
                    })
                  }
                >
                  {format}
                </button>
              ))}
              <button className="pill" onClick={() => frame.current?.contentWindow?.print()}>
                Print / PDF
              </button>
              <button className="pill" disabled={busy} onClick={() => save()}>
                {saved ? "Save on device" : "Save in memory"}
              </button>
            </div>
            <p>
              Preview supports headings, lists and paragraphs. ZIP includes all six diagrams,
              including sections omitted from the document.
            </p>
            <div className="grid min-w-0 gap-3 lg:grid-cols-2">
              <label className="min-w-0">
                Markdown source
                <textarea
                  className="box mt-2 h-[52vh] w-full font-mono text-sm"
                  aria-label="Markdown source"
                  maxLength={1000000}
                  disabled={busy}
                  value={md}
                  onChange={(e) => {
                    write(e.target.value);
                    mark(true);
                  }}
                />
              </label>
              <div>
                Live preview
                <iframe
                  ref={frame}
                  title="Document preview"
                  className="mt-2 h-[52vh] w-full rounded-xl"
                  sandbox="allow-same-origin allow-modals"
                  srcDoc={page}
                />
              </div>
            </div>
            <details>
              <summary>Source evidence · generated sections</summary>
              <Rows
                items={order.flatMap((i) => book.parts[i]!.sites)}
                render={(at) => (
                  <button
                    className="jump"
                    onClick={() => {
                      if (allow()) {
                        close();
                        go(at);
                      }
                    }}
                  >
                    {at.path}:{at.line}
                  </button>
                )}
              />
            </details>
            <div className="bar">
              <h3>Diagrams</h3>
              <select
                aria-label="Diagram type"
                className="pill"
                value={chart}
                onChange={(e) => pick(Number(e.target.value))}
              >
                {book.charts.map((x, i) => (
                  <option key={i} value={i}>
                    {x.title}
                  </option>
                ))}
              </select>
              <CopyButton value={diagram.mermaid} label="Copy Mermaid" />
              <button
                className="pill"
                onClick={() =>
                  download("diagram.svg", new Blob([diagram.svg], { type: "image/svg+xml" }))
                }
              >
                Download SVG
              </button>
              <label>
                <input
                  type="checkbox"
                  checked={embed}
                  onChange={(e) => include(e.target.checked)}
                />{" "}
                Include all diagrams in HTML and print
              </label>
            </div>
            <div className="grid min-w-0 gap-3 lg:grid-cols-2">
              <textarea
                aria-label="Mermaid source"
                className="box min-h-48 font-mono text-sm"
                readOnly
                value={diagram.mermaid}
              />
              <iframe
                sandbox=""
                title="Diagram preview"
                className="h-80 w-full rounded-xl"
                srcDoc={html("", [diagram.svg])}
              />
            </div>
          </>
        )}
      </section>
    </dialog>
  );
}
