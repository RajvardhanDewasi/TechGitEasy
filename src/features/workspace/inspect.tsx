"use client";
import { ArrowLeft, FolderGit2, LoaderCircle, ArrowUpRight } from "lucide-react";
import { tools } from "./extensions";

import dynamic from "next/dynamic";
import { GraphExplorer, GraphSummary } from "./graph-explorer";
import Link from "next/link";
import { useAnalysis } from "./use-analysis";
import { Summary, Routes, type Navigate } from "./semantic";
import type { Declaration, Span } from "@/analysis/semantic/model";
import { RegisterTools } from "./session";
import { Technologies } from "./repository-card";
import { Badge } from "@/components/ui/display";
import { views, type ViewId } from "./routes";
import { useState, useMemo, useEffect, useRef, useContext, useLayoutEffect } from "react";
import { Input } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { useAccount } from "@/features/account";
import { publicImport } from "@/lib/metadata";
import { cloud, cloudMessage } from "./cloud";
import type { Project, Meta } from "@/ingestion/analyze";
const ImportedMap = dynamic(() => import("./imported-map"), {
  ssr: false,
  loading: () => <p role="status">Loading architecture…</p>,
});
const Extensions = dynamic(() => import("./extensions").then((m) => m.default), { ssr: false });
const Publisher = dynamic(() => import("./publisher"), { ssr: false });
const Debt = dynamic(() => import("./debt"), { ssr: false });
const Chat = dynamic(() => import("./chat"), { ssr: false });
const Review = dynamic(() => import("./review"), { ssr: false });
const Explorer = dynamic(() => import("./source"), { ssr: false });
export function jobWorker() {
  return new Worker(new URL("../../workers/import.worker.ts", import.meta.url), {
    type: "module",
  });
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
  returnLabel = "repositories",
  initialVersion,
  pair,
  project,
  close,
  returnToPage = close,
  saved = true,
  auto = false,
  initialTool,
  displayName,
  mapLink,
  sourceLink,
}: {
  returnLabel?: string;
  returnToPage?: () => void;
  initialVersion?: import("@/analysis/semantic/model").Result;
  pair?: import("@/analysis/revisions").Pair;
  project: Project;
  close: () => void;
  saved?: boolean;
  auto?: boolean;
  initialTool?: ViewId;
  displayName?: string;
  sourceLink?: number[];
  mapLink?: { node: string; completed: number };
}) {
  const { scope } = useAccount();
  const { meta: m, files } = project;
  const projectLabel = displayName ?? m.origin.name;
  const [code, view] = useState(!!sourceLink || initialTool === "code"),
    [visited, visit] = useState(!!sourceLink || initialTool === "code"),
    [destination, point] = useState(mapLink),
    [jumpId, jump] = useState(0),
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
  } = useAnalysis(project, saved, auto, initialVersion);
  const dialog = useRef<HTMLDialogElement>(null),
    [chat, setChat] = useState<{ node?: number }>();
  function ask(node?: number) {
    setChat({ node });
    dialog.current?.showModal();
  }
  const [publication, publish] =
    useState<Pick<import("@/analysis/documents").Input, "impact" | "selection">>();
  const [tool, chooseTool] = useState(""),
    [alternate, visitVersion] = useState<import("@/analysis/revisions").Version>();
  const [quality, showQuality] = useState(false);
  const [tests, showTests] = useState(false);
  const [impact, showImpact] = useState(!!pair),
    [entry, setEntry] = useState<{ id: number; node?: number } | undefined>(
      pair ? { id: 1 } : undefined,
    ),
    [tracing, lock] = useState(false);
  function review(node?: number, testsMode = false) {
    showTests(testsMode);
    view(false);
    showApi(false);
    showGraph(false);
    setMap(false);
    showQuality(false);
    showImpact(true);
    setEntry((old) => (node === undefined && old ? old : { id: (old?.id ?? 0) + 1, node }));
  }
  function architecture(i: number) {
    if (!r) return;
    showQuality(false);
    showImpact(false);
    view(false);
    point({ node: "n" + i, completed: r.completed });
    jump((id) => id + 1);
    mount(true);
    setMap(true);
  }
  const go: Navigate = (at, s) => {
    showQuality(false);
    showImpact(false);
    dialog.current?.close();
    start({ ...at });
    choose(s);
    showApi(false);
    showGraph(false);
    setMap(false);
    visit(true);
    view(true);
  };
  const inTool = quality || impact || code || api || graph || map;
  const [pending, queue] = useState(
    initialTool === "code" || initialTool === "overview" ? undefined : initialTool,
  );
  function overview() {
    queue(undefined);
    showQuality(false);
    showImpact(false);
    view(false);
    showApi(false);
    showGraph(false);
    setMap(false);
    if (/^#(map|code)=/.test(location.hash))
      history.replaceState(history.state, "", location.pathname + location.search);
    const area = document.getElementById("workspace-content");
    area?.scrollTo(0, 0);
    area?.focus({ preventScroll: true });
  }
  const current: ViewId = impact
    ? tests
      ? "tests"
      : "impact"
    : quality
      ? "quality"
      : map
        ? "architecture"
        : graph
          ? "dependencies"
          : api
            ? "api"
            : code
              ? "code"
              : "overview";
  function openView(id: ViewId) {
    queue(undefined);
    if (id === "assistant") return ask();
    if (id === "reports" || id === "documentation") return publish({});
    if (id === "impact" || id === "tests") return review(undefined, id === "tests");
    if (id === "overview") return overview();
    showQuality(id === "quality");
    showImpact(false);
    view(id === "code");
    if (id === "code") visit(true);
    showApi(id === "api");
    showGraph(id === "dependencies");
    if (id === "dependencies") seed(0);
    setMap(id === "architecture");
    if (id === "architecture") mount(true);
  }
  const register = useContext(RegisterTools);
  useLayoutEffect(() => {
    document.getElementById("workspace-content")?.scrollTo(0, 0);
  }, [m.snapshot]);
  const actions = useRef({ openView, returnToPage });
  useLayoutEffect(() => {
    actions.current = { openView, returnToPage };
  });
  const enabledViews = useMemo(() => {
    const available: ViewId[] = ["overview", "code"];
    if (r) available.push("api");
    if (r?.graph) {
      available.push(
        "architecture",
        "dependencies",
        "assistant",
        "impact",
        "tests",
        "documentation",
        "reports",
      );
      if (r.quality) available.push("quality");
    }
    return available;
  }, [r]);
  useEffect(() => {
    if (!pending || busy || !enabledViews.includes(pending)) return;
    const timer = setTimeout(() => actions.current.openView(pending), 0);
    return () => clearTimeout(timer);
  }, [pending, busy, enabledViews]);
  useLayoutEffect(() => {
    if (alternate) return;
    register({
      name: projectLabel,
      active: current,
      available: enabledViews,
      leave: () => actions.current.returnToPage(),
      open: (id) => {
        document.getElementById("workspace-content")?.scrollTo(0, 0);
        actions.current.openView(id);
      },
    });
    return () => register();
  }, [alternate, current, projectLabel, enabledViews, register]);
  if (alternate)
    return (
      <Inspect
        key={alternate.r.snapshot}
        initialVersion={alternate.r}
        project={alternate.project}
        saved={false}
        close={() => visitVersion(undefined)}
      />
    );
  return (
    <div className="ws-page lab stack">
      {tool && r?.graph && (
        <Extensions
          saved={saved}
          current={{ r, project }}
          tool={tool}
          close={() => chooseTool("")}
          open={(value) => {
            chooseTool("");
            visitVersion(value);
          }}
          go={(at) => {
            chooseTool("");
            go(at);
          }}
        />
      )}
      <div className="bar spread">
        <div className="bar">
          <h1 className="bar text-xl font-semibold">
            <FolderGit2 size={22} className="text-primary" />
            {projectLabel}
          </h1>
          <Badge>
            {m.origin.source} · {saved ? "Local" : "Memory"}
          </Badge>
          {m.origin.source === "GitHub" && (
            <span className="repo-branch">{m.origin.branch}</span>
          )}
        </div>
        <div className="bar">
          {inTool && (
            <button className="ws-return" onClick={overview}>
              <ArrowLeft size={16} aria-hidden />
              Back to overview
            </button>
          )}
          <button className="pill" onClick={close}>
            {initialVersion && !pair
              ? "Back to previous revision"
              : pair
                ? "Back to pull request import"
                : "Back to " + returnLabel}
          </button>
        </div>
      </div>
      {r?.graph && (
        <dialog
          className="m-auto max-h-[88vh] w-[min(760px,95vw)] overflow-auto bg-transparent text-inherit backdrop:bg-black/50"
          ref={dialog}
        >
          <div className="box stack">
            <button className="pill" onClick={() => dialog.current?.close()}>
              Close assistant
            </button>
            {chat && (
              <Chat
                key={scope + r.completed}
                local={{ project, r, saved, node: chat.node, go }}
              />
            )}
          </div>
        </dialog>
      )}
      {pair && (
        <section className="box stack break-all">
          <h2>
            PR #{pair.pr.number} · {pair.pr.title}
          </h2>
          <p>
            Merge base {pair.pr.merge} · Head {pair.pr.head}
          </p>
          <p>
            {pair.pr.files.length} / {pair.pr.total} GitHub changes ·{" "}
            {pair.pr.incomplete ? "Incomplete file list" : "Review excluded files separately"}
          </p>
          <details>
            <summary>PR review · quality, APIs and regression tests</summary>
            <pre className="whitespace-pre-wrap">{pair.summary}</pre>
          </details>
          <button
            className="pill"
            onClick={() => {
              const a = document.createElement("a");
              a.href = URL.createObjectURL(new Blob([pair.summary], { type: "text/markdown" }));
              a.download = "PR-" + pair.pr.number + ".md";
              a.click();
              setTimeout(() => URL.revokeObjectURL(a.href), 1000);
            }}
          >
            Export PR report
          </button>
        </section>
      )}
      {publication && r?.graph && (
        <Publisher
          key={"documents-" + r.completed}
          saved={saved}
          input={{ project, r, ...publication }}
          go={go}
          close={() => publish(undefined)}
        />
      )}
      <div className="bar repo-tools" role="group" aria-label="Repository tools">
        {views.map(({ id, icon: Icon, label }) => {
          if (id === "reports" || !enabledViews.includes(id)) return null;
          const titles: Partial<Record<ViewId, string>> = {
            documentation: "Documentation & reports",
            assistant: "Repository assistant",
            impact: "Impact Analyzer",
            dependencies: "Dependency Explorer",
          };
          return (
            <button
              key={id}
              className="pill"
              aria-pressed={current === id}
              onClick={() => openView(id)}
            >
              <Icon size={15} aria-hidden />
              {titles[id] ?? label}
            </button>
          );
        })}
      </div>
      {r?.graph && !busy && !tracing && (
        <div className={map ? "bar order-last" : "bar"}>
          {tools.map((name) => (
            <button className="pill" key={name} onClick={() => chooseTool(name)}>
              {name}
            </button>
          ))}
        </div>
      )}
      <div className={map && r?.graph && !busy && !pending ? "bar order-last" : "bar"}>
        <span role="status" className="bar">
          {busy && <LoaderCircle size={15} className="motion-safe:animate-spin text-primary" />}
          {status}
        </span>
        {!available && !busy && (
          <p>
            Choose a repository with JavaScript or TypeScript to run analysis.{" "}
            <Link className="jump" href="/workspace/repositories">
              Select Repository
            </Link>
          </p>
        )}
        {pending && !busy && (
          <span>
            {available ? "Run full analysis to open " : "Unavailable for this snapshot · "}
            {views.find((v) => v.id === pending)?.label}
          </span>
        )}
        {r?.incremental && (
          <small>
            {r.incremental.reason} · {r.incremental.retained} unchanged /{" "}
            {r.incremental.invalidated} invalidated
          </small>
        )}
        {busy
          ? status !== "Checking local analysis…" && (
              <Button variant="outline" onClick={cancel}>
                Cancel analysis
              </Button>
            )
          : !pair &&
            available &&
            !tracing && (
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
            key={JSON.stringify([r.completed, destination, jumpId])}
            saved={saved}
            result={r}
            graph={r.graph}
            index={index}
            active={map}
            link={destination}
            impact={review}
            ask={ask}
            go={go}
            dependencies={(i) => {
              seed(i);
              setMap(false);
              showGraph(true);
            }}
          />
        </div>
      )}
      {visited && (
        <Explorer
          project={project}
          saved={saved}
          r={r}
          index={index}
          initial={initial}
          symbol={symbol}
          sourceLink={sourceLink}
          active={code && !map && !graph && !api}
          architecture={(node) => architecture(Number(node.slice(1)))}
          impact={review}
          ask={ask}
        />
      )}
      {entry && r?.graph && (
        <Review
          key={r.completed + "-" + entry.id}
          project={project}
          r={r}
          pair={pair}
          initial={entry.node}
          saved={saved}
          tests={tests}
          publish={(impact, selection) => publish({ impact, selection })}
          toggleTests={() => showTests(!tests)}
          active={impact}
          busy={busy}
          ask={ask}
          lock={lock}
          go={go}
          map={architecture}
        />
      )}
      {quality && r?.quality && r.graph ? (
        <Debt key={"quality-" + r.completed} r={r} go={go} map={architecture} />
      ) : impact && r?.graph ? null : map && r?.graph ? null : graph && r?.graph ? (
        <GraphExplorer
          initial={dependency}
          key={"dependencies-" + r.completed}
          graph={r.graph}
          go={go}
        />
      ) : api && r && index ? (
        <Routes r={r} index={index} go={go} />
      ) : code ? null : (
        <>
          <div className="repo-metrics">
            {(
              [
                ["code", "Accepted files", files.length],
                ["architecture", "Graph nodes", r?.graph?.nodes.length],
                ["dependencies", "Relationships", r?.graph?.edges.length],
                [
                  "quality",
                  "Peak complexity",
                  r?.graph
                    ? r.quality?.functions.reduce((max, fn) => Math.max(max, fn.complexity), 0)
                    : undefined,
                ],
              ] as const
            ).map(
              ([id, label, count]) =>
                count !== undefined && (
                  <button className="box" key={id} onClick={() => openView(id)}>
                    <span className="bar spread">
                      {label}
                      <ArrowUpRight size={16} />
                    </span>
                    <strong>{count.toLocaleString()}</strong>
                  </button>
                ),
            )}
          </div>
          <section className="box stack">
            <Technologies names={m.technologies.map((t) => t.name)} />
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
          {r?.quality && r.graph && (
            <section className="box stack">
              <h2>Code quality</h2>
              <p>
                {r.quality.functions.length} functions · Peak complexity{" "}
                {r.quality.functions.reduce((n, f) => Math.max(n, f.complexity), 0)} ·{" "}
                {r.quality.fixed.filter((f) => f.candidate).length} review candidates ·{" "}
                {r.graph?.cycles.modules.length} runtime import cycles
              </p>
              <Button variant="outline" onClick={() => showQuality(true)}>
                Review quality
              </Button>
            </section>
          )}
          {r?.graph && <GraphSummary graph={r.graph} open={() => showGraph(true)} />}
          {r && index && (
            <Summary
              r={r}
              index={index}
              go={go}
              explore={() => {
                visit(true);
                view(true);
              }}
              api={() => showApi(true)}
            />
          )}
          <div className="ws-columns">
            <section className="box stack">
              <h2>Languages by accepted bytes</h2>
              {m.languages.map((l) => (
                <div key={l.language}>
                  <p>
                    {l.language} · {l.percent.toFixed(1)}% · {l.count} files · {l.bytes} bytes ·{" "}
                    {l.lines} lines
                  </p>
                  <progress
                    aria-label={l.language + " share"}
                    max={100}
                    value={l.percent}
                    className="repo-language"
                  />
                </div>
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
            {!r && available && (
              <p>Run local analysis to inspect code quality and search evidence.</p>
            )}
          </section>
          <Sync meta={m} />
        </>
      )}
    </div>
  );
}
