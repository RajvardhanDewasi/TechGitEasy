"use client";
import dynamic from "next/dynamic";
import { GraphExplorer, GraphSummary } from "./graph-explorer";
import { useAnalysis } from "./use-analysis";
import { Summary, Routes, Symbols, type Navigate } from "./semantic";
import type { Result, Declaration, Span } from "@/analysis/semantic/model";
import type { Index } from "@/analysis/semantic";
import { useState, useEffect, useCallback } from "react";
import { CopyButton } from "@/components/ui/developer";
import { Input } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { useAccount } from "@/features/account";
import { publicImport } from "@/lib/metadata";
import { cloud, cloudMessage } from "./cloud";
import type { Project, Meta } from "@/ingestion/analyze";
import type { Folder } from "@/ingestion/scan";
import type { Start, Reply, Hit } from "@/ingestion/messages";
const ImportedMap = dynamic(() => import("./imported-map"), {
  ssr: false,
  loading: () => <p role="status">Loading architecture…</p>,
});
const Editor = dynamic(() => import("./monaco"), { ssr: false });
export function jobWorker() {
  return new Worker(new URL("../../workers/import.worker.ts", import.meta.url), {
    type: "module",
  });
}
function Folders({
  node,
  active,
  pick,
}: {
  node: Folder;
  active: string;
  pick: (path: string) => void;
}) {
  return (
    <div className="pl-3">
      {node.children.map((child) => (
        <details key={child.path} open={active.startsWith(child.path + "/") || undefined}>
          <summary>
            {child.name} · {child.count}
          </summary>
          <Folders node={child} active={active} pick={pick} />
        </details>
      ))}
      {node.files.map((path) => (
        <button
          className="row w-full text-left"
          key={path}
          aria-pressed={active === path}
          onClick={() => pick(path)}
        >
          {path.split("/").at(-1)}
        </button>
      ))}
    </div>
  );
}
function Explorer({
  project,
  r,
  index,
  initial,
  symbol,
}: {
  project: Project;
  r?: Result;
  index?: Index;
  initial?: Span;
  symbol?: Declaration;
}) {
  const [span, highlight] = useState(initial),
    [selected, select] = useState(symbol),
    [hint, message] = useState("");
  const { files, root } = project;
  const [tabs, setTabs] = useState([initial?.path ?? files[0]!.path]),
    [current, set] = useState(initial?.path ?? files[0]!.path),
    [line, jump] = useState(initial?.line ?? 1),
    [filter, find] = useState(""),
    [query, write] = useState(""),
    [hits, results] = useState<Hit[]>(),
    [single, scope] = useState(false);
  const file = files.find((f) => f.path === current);
  const pick = useCallback((path: string, n = 1) => {
    highlight(undefined);
    select(undefined);
    message("");
    set(path);
    jump(n);
    find("");
    setTabs((t) => (t.includes(path) ? t : [...t, path]));
  }, []);
  const go: Navigate = useCallback(
    (at, s) => {
      pick(at.path, at.line);
      highlight(at);
      select(s);
    },
    [pick],
  );
  const definition = useCallback(
    (l: number, c: number) => {
      const d = index?.atPosition(current, l, c);
      if (d) go(d.at, d);
      else message("No project declaration at that position.");
    },
    [current, index, go],
  );
  useEffect(() => {
    if (!query.trim()) return;
    const id = crypto.randomUUID();
    let worker: Worker | undefined;
    const timer = setTimeout(() => {
      worker = jobWorker();
      worker.onmessage = ({ data }: MessageEvent<Reply>) => {
        if (data.id === id && data.type === "matches") results(data.hits);
        worker?.terminate();
      };
      worker.postMessage({
        id,
        type: "search",
        query,
        files: (single ? files.filter((f) => f.path === current) : files).map(
          ({ path, code }) => ({ path, code }),
        ),
      } satisfies Start);
    }, 180);
    return () => {
      clearTimeout(timer);
      worker?.terminate();
    };
  }, [query, files, current, single]);
  return (
    <>
      <div className="real-code">
        <section className="box stack min-w-0">
          <h2>Files</h2>
          <Input
            aria-label="Search filenames"
            placeholder="Find a file…"
            value={filter}
            onChange={(e) => find(e.target.value)}
          />
          <div className="max-h-80 overflow-auto" key={current}>
            {filter ? (
              files
                .filter((f) => f.path.toLowerCase().includes(filter.toLowerCase()))
                .map((f) => (
                  <button className="row" key={f.path} onClick={() => pick(f.path)}>
                    {f.path}
                  </button>
                ))
            ) : (
              <Folders node={root} active={current} pick={pick} />
            )}
          </div>
          <Input
            aria-label="Search repository text"
            placeholder="Search text…"
            value={query}
            onChange={(e) => {
              write(e.target.value);
              results(undefined);
            }}
          />
          <label>
            <input
              type="checkbox"
              checked={single}
              onChange={() => {
                scope(!single);
                results(undefined);
              }}
            />{" "}
            Current file only
          </label>
          {query.trim() && (
            <div className="max-h-72 overflow-auto">
              <p>{hits ? hits.length + " matching lines (first 100)" : "Searching…"}</p>
              {hits?.map((h) => (
                <button
                  className="row text-left"
                  key={h.path + ":" + h.line}
                  onClick={() => pick(h.path, h.line)}
                >
                  {h.path}:{h.line} · {h.text}
                </button>
              ))}
            </div>
          )}
        </section>
        <section className="box stack min-w-0">
          <div className="bar">
            {tabs.map((t) => (
              <span key={t}>
                <button
                  className="pill inline-flex"
                  aria-pressed={current === t}
                  onClick={() => pick(t)}
                >
                  {t.split("/").at(-1)}
                </button>
                <button
                  className="p-2"
                  aria-label={"Close " + t}
                  onClick={() => {
                    const rest = tabs.filter((x) => x !== t);
                    setTabs(rest);
                    if (t === current) {
                      set(rest.at(-1) ?? "");
                      jump(1);
                    }
                  }}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
          {file ? (
            <>
              <div className="bar">
                {current.split("/").map((part, i, a) => (
                  <button
                    className="jump"
                    key={i}
                    onClick={() => find(a.slice(0, i + 1).join("/"))}
                  >
                    {part}
                    {i < a.length - 1 ? " /" : ""}
                  </button>
                ))}
                <CopyButton value={file.path} label="Copy path" />
                <CopyButton value={file.code} label="Copy file" />
              </div>
              <p>
                {file.language} · {file.kind} · {file.bytes} bytes · {file.lines} lines ·{" "}
                {file.blank} blank · Line {line}
              </p>
              <Editor
                code={file.code}
                line={line}
                span={span}
                onDefinition={index ? definition : undefined}
              />
              {index && (
                <p>
                  Ctrl-click or press F12 on a resolved reference to open its declaration.{" "}
                  {hint}
                </p>
              )}
            </>
          ) : (
            <p>Choose a file from the tree.</p>
          )}
        </section>
      </div>
      {r && index && (
        <Symbols
          r={r}
          index={index}
          go={go}
          current={current}
          selected={selected && index.getSymbolById(selected.id)}
        />
      )}
    </>
  );
}
function Sync({ meta }: { meta: Meta }) {
  const { user } = useAccount();
  const [name, set] = useState(""),
    [notice, tell] = useState("");
  const o = meta.origin;
  if (!user || o.source !== "GitHub" || meta.partial) return null;
  const body = {
    approved: true,
    name,
    url: o.url,
    commit: o.commit,
    hash: meta.manifest,
    fileCount: meta.accepted,
    languages: Object.fromEntries(meta.languages.map((l) => [l.language, l.count])),
  };
  return (
    <details className="box">
      <summary>Save public metadata to account</summary>
      <p>
        Only approve public projects. Send label, GitHub URL, commit, manifest digest and file
        counts by language. Local files stay here.
      </p>
      <Input aria-label="Public label" value={name} onChange={(e) => set(e.target.value)} />
      <pre className="whitespace-pre-wrap break-all">{JSON.stringify(body, null, 2)}</pre>
      <Button
        onClick={async () => {
          if (!publicImport.safeParse(body).success) {
            tell("Choose a neutral label using letters, numbers and spaces.");
            return;
          }
          try {
            await cloud(user.id, "repositories", "POST", body);
            tell("Cloud metadata saved.");
          } catch (e) {
            tell(cloudMessage(e) + " Local copy unchanged.");
          }
        }}
      >
        Approve metadata
      </Button>
      <p role="status">{notice}</p>
    </details>
  );
}
export function Inspect({
  project,
  close,
  saved = true,
  auto = false,
  mapLink,
}: {
  project: Project;
  close: () => void;
  saved?: boolean;
  auto?: boolean;
  mapLink?: { node: string; completed: number };
}) {
  const { meta: m, files } = project;
  const [code, view] = useState(false),
    [api, showApi] = useState(false),
    [graph, showGraph] = useState(false),
    [map, setMap] = useState(!!mapLink),
    [loaded, mount] = useState(!!mapLink),
    [dependency, seed] = useState(0),
    [initial, start] = useState<Span>(),
    [symbol, choose] = useState<Declaration>();
  const {
    result: r,
    index,
    busy,
    run,
    cancel,
    status,
    available,
  } = useAnalysis(project, saved, auto);
  const go: Navigate = (at, s) => {
    start(at);
    choose(s);
    showApi(false);
    showGraph(false);
    setMap(false);
    view(true);
  };
  return (
    <div className="ws-page lab stack">
      <div className="bar spread">
        <h1 className="text-xl font-semibold">{m.origin.name}</h1>
        <button className="pill" onClick={close}>
          Back to repositories
        </button>
      </div>
      <div className="bar">
        <Button
          variant={code || api || graph || map ? "outline" : "primary"}
          onClick={() => {
            view(false);
            showApi(false);
            showGraph(false);
            setMap(false);
          }}
        >
          Overview
        </Button>
        <Button
          variant={code ? "primary" : "outline"}
          onClick={() => {
            view(true);
            showApi(false);
            showGraph(false);
            setMap(false);
          }}
        >
          Code Explorer
        </Button>
        {r && (
          <Button
            variant={api ? "primary" : "outline"}
            onClick={() => {
              view(false);
              showApi(true);
              showGraph(false);
              setMap(false);
            }}
          >
            API Explorer
          </Button>
        )}
        {r?.graph && (
          <Button
            variant={map ? "primary" : "outline"}
            onClick={() => {
              view(false);
              showApi(false);
              showGraph(false);
              mount(true);
              setMap(true);
            }}
          >
            Architecture
          </Button>
        )}
        {r?.graph && (
          <Button
            variant={graph ? "primary" : "outline"}
            onClick={() => {
              showGraph(true);
              setMap(false);
              seed(0);
              showApi(false);
              view(false);
            }}
          >
            Dependency Explorer
          </Button>
        )}
      </div>
      <div className="bar">
        <span role="status">{status}</span>
        {busy
          ? status !== "Checking local analysis…" && (
              <Button variant="outline" onClick={cancel}>
                Cancel analysis
              </Button>
            )
          : available && (
              <>
                <Button onClick={() => run("semantic")}>
                  {r ? "Reanalyze repository" : "Run analysis"}
                </Button>
                <Button variant="outline" onClick={() => run("syntax")}>
                  Run syntax only
                </Button>
              </>
            )}
      </div>
      {loaded && r?.graph && index && (
        <div hidden={!map} className="min-w-0">
          <ImportedMap
            key={r.completed}
            saved={saved}
            result={r}
            graph={r.graph}
            index={index}
            active={map}
            link={mapLink}
            go={go}
            dependencies={(i) => {
              seed(i);
              setMap(false);
              showGraph(true);
            }}
          />
        </div>
      )}
      {map && r?.graph ? null : graph && r?.graph ? (
        <GraphExplorer initial={dependency} key={r.completed} graph={r.graph} go={go} />
      ) : api && r && index ? (
        <Routes r={r} index={index} go={go} />
      ) : code ? (
        <Explorer project={project} r={r} index={index} initial={initial} symbol={symbol} />
      ) : (
        <>
          <section className="box stack">
            <h2>
              {m.origin.source} · {m.partial ? "Partial import" : "Import complete"}
            </h2>
            {m.origin.source === "GitHub" && (
              <p>
                {m.origin.url} · {m.origin.branch} · {m.origin.commit}
              </p>
            )}
            <p>
              Snapshot <code data-testid="snapshot">{m.snapshot}</code>
            </p>
            <p>
              {new Date(m.time).toLocaleString()} · {m.duration} ms processing ·{" "}
              {m.bytes.toLocaleString()} accepted bytes
            </p>
            <div className="bar facts">
              {files.length + m.skips.length} discovered · {files.length} accepted ·{" "}
              {m.skips.length} skipped · {m.directories} directories · {m.lines} source and test
              lines
            </div>
            <p>
              {Object.entries(m.categories)
                .map(([k, n]) => k + " " + n)
                .join(" · ")}
            </p>
            {m.warnings.map((w) => (
              <p role="alert" key={w}>
                {w}
              </p>
            ))}
          </section>
          {r?.graph && <GraphSummary graph={r.graph} open={() => showGraph(true)} />}
          {r && index && (
            <Summary
              r={r}
              index={index}
              go={go}
              explore={() => view(true)}
              api={() => showApi(true)}
            />
          )}
          <div className="ws-columns">
            <section className="box stack">
              <h2>Languages by accepted bytes</h2>
              {m.languages.map((l) => (
                <p key={l.language}>
                  {l.language} · {l.percent.toFixed(1)}% · {l.count} files · {l.bytes} bytes ·{" "}
                  {l.lines} lines
                </p>
              ))}
              <h2>Largest source files</h2>
              {m.largest.map((f) => (
                <p key={f.path}>
                  {f.path} · {f.bytes} bytes
                </p>
              ))}
            </section>
            <section className="box stack">
              <h2>Technology evidence</h2>
              <p>Declarations and filenames only. Runtime use is unverified.</p>
              {!m.technologies.length && <p>No recognized declarations.</p>}
              {m.technologies.map((t, i) => (
                <p key={i}>
                  {t.name} {t.version} · {t.group} · {t.path} · {t.method}
                </p>
              ))}
            </section>
          </div>
          {["dependencies", "devDependencies"].map((k) => {
            const rows = m.packages.filter((p) => p.method === k);
            return (
              <details key={k} className="box">
                <summary>
                  {k} · {rows.length} declarations
                </summary>
                {rows.map((p, i) => (
                  <p key={i}>
                    {p.name} {p.version} · {p.path}
                  </p>
                ))}
              </details>
            );
          })}
          <details className="box">
            <summary>Test candidates</summary>
            {files
              .filter((f) => f.kind === "Test")
              .map((f) => (
                <p key={f.path}>{f.path}</p>
              ))}
          </details>
          <details className="box">
            <summary>Skipped files · {m.skips.length}</summary>
            {m.skips.map((s) => (
              <p key={s.path}>
                {s.path} · {s.reason}
              </p>
            ))}
          </details>
          <section className="box stack">
            <h2>Analysis status</h2>
            <p>
              Available · File tree and search, language statistics and technology evidence.
            </p>
            <p>Impact, AI, coverage and quality require future analysis.</p>
          </section>
          <Sync meta={m} />
        </>
      )}
    </div>
  );
}
