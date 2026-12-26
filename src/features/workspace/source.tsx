import dynamic from "next/dynamic";
import {
  useState,
  useRef,
  useMemo,
  useEffect,
  useLayoutEffect,
  useCallback,
  type CSSProperties,
} from "react";
import { z } from "zod";
import type { Project } from "@/ingestion/analyze";
import type { Result, Span, Declaration } from "@/analysis/semantic/model";
import type { Index } from "@/analysis/semantic";
import { CopyButton } from "@/components/ui/developer";
import { useAccount } from "@/features/account";
import { device } from "./device";
import { saveOptions, useOptions } from "./options";
import type { Place, Controls } from "./monaco";
import { Rows, Symbols, type Navigate } from "./semantic";
import { Files } from "./source-files";
import "./source.css";
const Editor = dynamic(() => import("./monaco"), {
  ssr: false,
  loading: ({ error }) => (
    <p>{error ? "Editor unavailable. Use plain text." : "Opening editor…"}</p>
  ),
});
const place = z.object({
  line: z.number().int().positive(),
  column: z.number().int().positive(),
  top: z.number().nonnegative().optional(),
  left: z.number().nonnegative().optional(),
});
const schema = z.object({
  tabs: z.array(z.string()),
  pins: z.array(z.string()),
  current: z.string(),
  positions: z.array(z.tuple([z.string(), place])),
});
type State = z.infer<typeof schema>;
type Point = { path: string; place: Place; span?: Span; id?: string };
type Props = {
  project: Project;
  saved: boolean;
  active: boolean;
  r?: Result;
  index?: Index;
  ask?: (node: number) => void;
  impact?: (node: number) => void;
  architecture: (node: string) => void;
  initial?: Span;
  symbol?: Declaration;
  sourceLink?: number[];
};
const first = { line: 1, column: 1 };
// Keep the fallback to three text runs even for files with thousands of short lines.
function PlainSource({
  code,
  line,
  numbers,
  wrap,
}: {
  code: string;
  line: number;
  numbers: boolean;
  wrap: boolean;
}) {
  const parts = useMemo(() => {
    const rows = code.split(/\r\n?|\n/).map((v, i) => (numbers ? i + 1 + "  " : "") + v + "\n");
    return {
      before: rows.slice(0, line - 1).join(""),
      selected: rows[line - 1],
      after: rows.slice(line).join(""),
    };
  }, [code, line, numbers]);
  const selected = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    selected.current?.scrollIntoView({ block: "nearest" });
  }, [parts]);
  return (
    <pre className="source-plain" style={{ whiteSpace: wrap ? "pre-wrap" : "pre" }}>
      {parts.before}
      <span ref={selected} className="line-focus">
        {parts.selected}
      </span>
      {parts.after}
    </pre>
  );
}
export default function Source(props: Props) {
  const { scope } = useAccount(),
    { project, saved } = props;
  const [state, set] = useState<State>();
  useEffect(() => {
    let live = true;
    async function load() {
      const row = saved
        ? await device(scope)
            .then((db) => db.readEditor(project.meta))
            .catch(() => null)
        : null;
      const parsed = schema.safeParse(row),
        path = project.files[0]?.path;
      const paths = new Set(project.files.map((f) => f.path));
      const valid =
        parsed.success &&
        parsed.data.tabs.every((t) => paths.has(t)) &&
        (!parsed.data.current || parsed.data.tabs.includes(parsed.data.current));
      if (live)
        set(
          valid
            ? parsed.data
            : { current: path ?? "", tabs: path ? [path] : [], positions: [], pins: [] },
        );
    }
    void load();
    return () => {
      live = false;
    };
  }, [project, saved, scope]);
  return state ? <Session {...props} state={state} scope={scope} /> : null;
}
function Session({
  project,
  saved,
  active,
  r,
  index,
  architecture,
  ask,
  impact,
  initial,
  symbol,
  state,
  scope,
  sourceLink,
}: Props & { state: State; scope: string }) {
  const { files, meta } = project,
    options = useOptions();
  const byPath = useMemo(() => new Map(files.map((f) => [f.path, f])), [files]);
  const paths = useMemo(() => Array.from(byPath.keys()).sort(), [byPath]);
  const [positions] = useState(() => new Map(state.positions));
  const [tabs, setTabs] = useState(state.tabs),
    [pins, pin] = useState(state.pins);
  const [point, setPoint] = useState<Point>(() => ({
    path: state.current,
    place: positions.get(state.current) ?? first,
  }));
  const { path, place: target, span } = point,
    file = byPath.get(path);
  const [closed, close] = useState<string[]>([]);
  const [history, navigate] = useState(() => ({ back: [] as Point[], forward: [] as Point[] }));
  const [selected, select] = useState<string>(),
    [selection, mark] = useState(""),
    [notice, tell] = useState(""),
    [peek, preview] = useState<Declaration>(),
    [menu, popup] = useState(false);
  const [full, expand] = useState(false),
    [quiet, focus] = useState(false),
    [plain, text] = useState(false);
  const [left, resizeLeft] = useState(21),
    [right, resizeRight] = useState(28);
  const root = useRef<HTMLDivElement>(null),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const current = useRef(point);
  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    timer.current = undefined;
    if (!saved) return;
    const db = await device(scope);
    return db.saveEditor(meta, {
      tabs,
      pins,
      current: path,
      positions: Array.from(positions),
    } satisfies State);
  }, [meta, path, pins, positions, saved, scope, tabs]);
  const schedule = useCallback(() => {
    if (!saved) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(
      () => void flush().catch(() => tell("Unable to save editor state.")),
      250,
    );
  }, [flush, saved]);
  useEffect(() => {
    schedule();
    function save() {
      if (timer.current) void flush().catch(() => {});
    }
    window.addEventListener("pagehide", save);
    return () => {
      window.removeEventListener("pagehide", save);
      save();
    };
  }, [flush, schedule]);
  const open = useCallback(
    (next: Point, remember = true) => {
      if (
        !byPath.has(next.path) ||
        (next.span &&
          (next.span.repo !== meta.repo ||
            next.span.snapshot !== meta.snapshot ||
            next.span.file !== byPath.get(next.path)?.id))
      ) {
        tell("Source unavailable in this snapshot.");
        return;
      }
      if (remember && current.current.path) {
        const previous = current.current;
        navigate((h) => ({ back: [...h.back.slice(-99), previous], forward: [] }));
      }
      current.current = next;
      positions.set(next.path, next.place);
      setPoint(next);
      select(next.id);
      preview(undefined);
      mark("");
      popup(false);
      tell("");
      setTabs((old) => (old.includes(next.path) ? old : [...old, next.path]));
    },
    [byPath, meta, positions],
  );
  const go: Navigate = useCallback(
    (at, d) =>
      open({ path: at.path, place: { line: at.line, column: at.column }, span: at, id: d?.id }),
    [open],
  );
  useLayoutEffect(() => {
    if (!active) {
      const frame = requestAnimationFrame(() => setPoint(current.current));
      return () => cancelAnimationFrame(frame);
    }
  }, [active]);
  const consumed = useRef<Span | undefined>(undefined);
  useLayoutEffect(() => {
    if (initial && initial !== consumed.current) {
      const frame = requestAnimationFrame(() => {
        consumed.current = initial;
        go(initial, symbol);
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [initial, symbol, go]);
  useLayoutEffect(() => {
    if (!sourceLink) return;
    const frame = requestAnimationFrame(() => {
      const [i, l, c] = sourceLink,
        linked = paths[i!];
      if (
        linked &&
        l &&
        c &&
        c <= (byPath.get(linked)?.code.split(/\r\n?|\n/)[l - 1]?.length ?? -2) + 1
      )
        open({ path: linked, place: { line: l, column: c } }, false);
      else tell("This source position is unavailable.");
    });
    return () => cancelAnimationFrame(frame);
  }, [sourceLink, paths, byPath, open]);
  function pick(path: string, line?: number, column = 1) {
    const place = line ? { line, column } : (positions.get(path) ?? first);
    open({
      path,
      place: { ...place },
      id: index?.atPosition(path, place.line, place.column)?.id,
    });
  }
  function travel(back: boolean) {
    const item = (back ? history.back : history.forward).at(-1);
    if (!item) return;
    const add = path ? [current.current] : [];
    navigate(
      back
        ? { back: history.back.slice(0, -1), forward: [...history.forward, ...add] }
        : { forward: history.forward.slice(0, -1), back: [...history.back, ...add] },
    );
    open(item, false);
  }
  useEffect(() => {
    if (!active) return;
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") {
        popup(false);
        preview(undefined);
        expand(false);
        focus(false);
        return;
      }
      if (
        (!e.ctrlKey && !e.metaKey) ||
        e.altKey ||
        document.querySelector('[role="dialog"][aria-modal="true"]')
      )
        return;
      const k = e.key.toLowerCase(),
        label = e.shiftKey
          ? k === "f"
            ? "Search repository text"
            : k === "o" && index
              ? "File symbols"
              : ""
          : k === "p"
            ? "Search filenames"
            : "";
      if (!label) return;
      e.preventDefault();
      e.stopPropagation();
      focus(false);
      requestAnimationFrame(() => {
        const input = root.current?.querySelector<HTMLInputElement>(
          '[aria-label="' + label + '"]',
        );
        input?.focus();
        input?.select();
      });
    }
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [active, index]);
  const d = selected ? index?.getSymbolById(selected) : undefined;
  const occurrences = useMemo(
    () =>
      d && index
        ? [
            ...(d.nameAt ? [d.nameAt] : []),
            ...index.findReferences(d.id).map((x) => x.at),
          ].filter((s) => s.path === path)
        : [],
    [index, d, path],
  );
  const g = r?.graph;
  const node = useMemo(() => new Map(g?.nodes.map((n, i) => [n.key, i])), [g]);
  const fileId = file ? node.get("file:" + file.id) : undefined,
    symbolId = d ? node.get(d.id) : undefined,
    id = symbolId ?? fileId;
  const edges = useMemo(
    () =>
      id === undefined ? [] : (g?.edges.filter((e) => e.from === id || e.to === id) ?? []),
    [g, id],
  );
  if (!active) return null;
  function action(key: string, line: number, column: number) {
    const s = index?.atPosition(path, line, column);
    popup(key === "menu");
    select(s?.id);
    if (key === "menu") return;
    if (!s) {
      tell("No project declaration at that position.");
      return;
    }
    if (key === "definition") go(s.at, s);
    if (key === "peek") preview(s);
    if (key === "references") references();
  }
  const controls: Controls = {
    place: target,
    occurrences,
    action,
    hover: (l, c) => {
      const s = index?.atPosition(path, l, c);
      return s ? s.signature + " · " + s.at.path + ":" + s.at.line : undefined;
    },
    move: (place, value) => {
      const last = current.current;
      if (last.path !== path) return;
      const same = last.place.line === place.line && last.place.column === place.column;
      const next = same ? last.id : index?.atPosition(path, place.line, place.column)?.id;
      current.current = { ...last, place, id: next, span: same ? last.span : undefined };
      positions.set(path, place);
      schedule();
      mark(value);
      if (!same) {
        select(next);
        popup(false);
        preview(undefined);
        tell("");
      }
    },
  };
  async function share() {
    try {
      const { line, column } = current.current.place;
      const token = await flush();
      await navigator.clipboard.writeText(
        location.origin +
          "/workspace/repositories#code=" +
          [token, paths.indexOf(path), line, column].join("."),
      );
      tell("Source link copied for this browser profile and account.");
    } catch {
      tell("Could not copy the local link.");
    }
  }
  function divider(name: string, value: number, resize: (n: number) => void, sign: number) {
    const change = (n: number) => resize(Math.min(34, Math.max(16, n)));
    return (
      <div
        className="source-divider"
        role="separator"
        aria-orientation="vertical"
        tabIndex={0}
        aria-label={name}
        aria-valuenow={Math.round(value)}
        aria-valuemin={16}
        aria-valuemax={34}
        onKeyDown={(e) => {
          if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
            e.preventDefault();
            change(value + sign * (e.key === "ArrowLeft" ? -1 : 1));
          }
        }}
        onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
        onPointerMove={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
          const rect = e.currentTarget.parentElement!.getBoundingClientRect();
          change(
            ((sign === 1 ? e.clientX - rect.left : rect.right - e.clientX) * 100) / rect.width,
          );
        }}
      />
    );
  }
  function references() {
    focus(false);
    popup(false);
    requestAnimationFrame(() => {
      const el = root.current?.querySelector<HTMLDetailsElement>("[data-references]");
      if (el) {
        el.open = true;
        el.scrollIntoView({ block: "nearest" });
        el.querySelector("summary")?.focus();
      }
    });
  }
  const actions = (
    <>
      {d && (
        <>
          <button onClick={() => go(d.at, d)}>Go to definition</button>
          <button
            onClick={() => {
              preview(d);
              popup(false);
            }}
          >
            Peek definition
          </button>
          <button onClick={references}>Find all references</button>
          <span className="inline-flex items-center">
            Signature
            <CopyButton value={d.signature} label="Copy signature" />
          </span>
        </>
      )}
      {selection && (
        <span className="inline-flex items-center">
          Selection
          <CopyButton value={selection} label="Copy selection" />
        </span>
      )}
      <span className="inline-flex items-center">
        Path
        <CopyButton value={path} label="Copy path" />
      </span>
      {ask && id !== undefined && <button onClick={() => ask(id)}>Ask AI</button>}
      {impact && id !== undefined && <button onClick={() => impact(id)}>Analyze impact</button>}
      {fileId !== undefined && (
        <button onClick={() => architecture("n" + fileId)}>File in graph</button>
      )}
      {symbolId !== undefined && (
        <button onClick={() => architecture("n" + symbolId)}>Symbol in graph</button>
      )}
    </>
  );
  return (
    <div
      className={
        "source-work stack" + (full ? " source-full" : "") + (quiet ? " source-quiet" : "")
      }
      ref={root}
    >
      <div className="bar source-tools">
        <button disabled={!history.back.length} onClick={() => travel(true)}>
          ← Back
        </button>
        <button disabled={!history.forward.length} onClick={() => travel(false)}>
          Forward →
        </button>
        <button
          disabled={!closed.length}
          onClick={() => {
            pick(closed.at(-1)!);
            close(closed.slice(0, -1));
          }}
        >
          Reopen
        </button>
        {(
          [
            ["wrap", "Wrap"],
            ["mini", "Minimap"],
            ["lines", "Line numbers"],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            aria-pressed={options[k]}
            onClick={() => {
              setPoint(current.current);
              saveOptions({ ...options, [k]: !options[k] });
            }}
          >
            {label}
          </button>
        ))}
        <button
          aria-pressed={plain}
          onClick={() => {
            setPoint(current.current);
            text(!plain);
          }}
        >
          Plain text
        </button>
        <button aria-pressed={quiet} onClick={() => focus(!quiet)}>
          Distraction free
        </button>
        <button onClick={() => expand(!full)}>{full ? "Exit fullscreen" : "Fullscreen"}</button>
      </div>
      {notice && <p role="status">{notice}</p>}
      <div
        className="real-code source-grid"
        style={{ "--tree": left + "%", "--inspector": right + "%" } as CSSProperties}
      >
        <Files project={project} current={path} pick={pick} />
        {divider("File panel", left, resizeLeft, 1)}
        <section className="box stack min-w-0">
          <div className="source-tabs">
            {[...tabs]
              .sort((a, b) => Number(pins.includes(b)) - Number(pins.includes(a)))
              .map((t) => (
                <span key={t}>
                  <button
                    ref={
                      path === t
                        ? (el) => {
                            if (el && el.parentElement?.parentElement) {
                              const tabs = el.parentElement.parentElement;
                              if (tabs.scrollWidth > tabs.clientWidth)
                                tabs.scrollLeft = el.parentElement.offsetLeft - tabs.offsetLeft;
                            }
                          }
                        : undefined
                    }
                    title={t}
                    aria-pressed={path === t}
                    onClick={() => pick(t)}
                  >
                    {t.split("/").at(-1)}
                  </button>
                  <button
                    aria-label={(pins.includes(t) ? "Unpin " : "Pin ") + t}
                    onClick={() =>
                      pin(pins.includes(t) ? pins.filter((x) => x !== t) : [...pins, t])
                    }
                  >
                    {pins.includes(t) ? "◆" : "◇"}
                  </button>
                  <button
                    aria-label={"Close " + t}
                    onClick={() => {
                      const rest = tabs.filter((x) => x !== t);
                      setTabs(rest);
                      pin(pins.filter((x) => x !== t));
                      close([...closed.slice(-39), t]);
                      if (path === t) {
                        if (rest.length) pick(rest.at(-1)!);
                        else {
                          current.current = { path: "", place: first };
                          setPoint(current.current);
                          select(undefined);
                        }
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
              <div className="bar break-all">
                {path.split("/").join(" / ")}
                <CopyButton value={file.code} label="Copy file" />
                {saved && <button onClick={share}>Copy source link</button>}
              </div>
              <small>
                {file.language} · {file.kind} · {file.bytes} bytes · {file.lines} lines ·{" "}
                {file.blank} blank · Line {target.line}
              </small>
              <div
                role={menu ? "group" : undefined}
                aria-label={menu ? "Source context actions" : undefined}
                className={menu ? "source-popup box bar" : "bar source-actions"}
              >
                {actions}
                {menu && <button onClick={() => popup(false)}>Dismiss</button>}
              </div>
              {peek && (
                <div className="box stack">
                  <button className="jump" onClick={() => go(peek.at, peek)}>
                    {peek.at.path}:{peek.at.line} · Open definition
                  </button>
                  <pre className="max-h-44 overflow-auto">
                    {byPath
                      .get(peek.at.path)
                      ?.code.slice(peek.at.start, Math.min(peek.at.end, peek.at.start + 5000))}
                  </pre>
                  <button onClick={() => preview(undefined)}>Close peek</button>
                </div>
              )}
              {plain ? (
                <PlainSource
                  key={path}
                  code={file.code}
                  line={target.line}
                  numbers={options.lines}
                  wrap={options.wrap}
                />
              ) : (
                <Editor
                  key={path}
                  path={path}
                  code={file.code}
                  line={target.line}
                  span={span}
                  controls={controls}
                />
              )}
              <small>
                {index
                  ? "F12 or Ctrl+click · Definition   Shift+F12 · References   Alt+F12 · Peek"
                  : "Run analysis to enable semantic navigation."}
              </small>
            </>
          ) : (
            <p>Choose a file from the tree.</p>
          )}
        </section>
        {divider("Inspector panel", right, resizeRight, -1)}
        <aside className="stack source-side">
          {g && id !== undefined && (
            <section className="box stack">
              <h2>Relationships · {edges.length}</h2>
              <strong>{g.nodes[id]?.label}</strong>
              <Rows
                items={edges}
                render={(edge) => {
                  const incoming = edge.to === id,
                    n = g.nodes[incoming ? edge.from : edge.to]!;
                  return (
                    <details>
                      <summary>
                        {incoming ? "Incoming" : "Outgoing"} {edge.type} · {n.label} ·{" "}
                        {edge.layer}
                      </summary>
                      <button
                        className="jump"
                        onClick={() => go(n.at, index?.getSymbolById(n.key))}
                      >
                        Open {n.label}
                      </button>
                      <Rows
                        items={edge.sites}
                        render={(s) => (
                          <button className="row text-left" onClick={() => go(s.at)}>
                            {s.at.path}:{s.at.line} · {s.rule}
                          </button>
                        )}
                      />
                    </details>
                  );
                }}
              />
            </section>
          )}
          {r && index ? (
            <Symbols r={r} index={index} current={path} go={go} selected={d} />
          ) : (
            <p className="box">
              Semantic index unavailable. Search accepted text files locally.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
