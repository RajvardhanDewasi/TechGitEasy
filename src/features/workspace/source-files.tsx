import { useEffect, useState, useRef } from "react";
import type { Project } from "@/ingestion/analyze";
import type { Folder } from "@/ingestion/scan";
import type { Match, Search, SearchReply } from "@/analysis/source-search";
import { Input } from "@/components/ui/fields";

type PickFile = (path: string, line?: number, column?: number) => void;
function Branch({
  folder,
  current,
  pick,
}: {
  folder: Folder;
  current: string;
  pick: PickFile;
}) {
  return (
    <div className="pl-2">
      {folder.children.map((child) => (
        <details key={child.path} open={current.startsWith(child.path + "/") || undefined}>
          <summary>
            {child.name} · {child.count}
          </summary>
          <Branch folder={child} current={current} pick={pick} />
        </details>
      ))}
      {folder.files.map((path) => (
        <button
          className="row w-full text-left"
          aria-pressed={current === path}
          key={path}
          title={path}
          onClick={() => pick(path)}
        >
          {path.split("/").at(-1)}
        </button>
      ))}
    </div>
  );
}
export function Files({
  project: { root, files },
  current,
  pick,
}: {
  project: Project;
  current: string;
  pick: PickFile;
}) {
  const tree = useRef<HTMLDivElement>(null);
  const [filter, find] = useState(""),
    [query, write] = useState(""),
    [single, scope] = useState(false),
    [word, whole] = useState(false),
    [regex, pattern] = useState(false),
    [exact, matchCase] = useState(false),
    [hits, set] = useState<Match[] | string>([]);
  const path = single ? current : "";
  useEffect(() => {
    if (!query) return;
    let worker: Worker | undefined, limit: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;
    function stop() {
      stopped = true;
      clearTimeout(limit);
      if (worker) {
        worker.onerror = null;
        worker.onmessage = null;
        worker.terminate();
      }
    }
    function finish(value: Match[] | string) {
      if (stopped) return;
      stop();
      set(value);
    }
    const timer = setTimeout(() => {
      try {
        const current = new Worker(new URL("../../workers/search.worker.ts", import.meta.url), {
          type: "module",
        });
        worker = current;
        // Cold downloads must not consume the bounded expression execution time.
        limit = setTimeout(
          () => finish("Search could not start. Check your connection and try again."),
          20000,
        );
        current.onerror = () => finish("Search unavailable.");
        current.onmessage = ({ data }: MessageEvent<SearchReply>) => {
          if (stopped) return;
          switch (data.type) {
            case "READY":
              clearTimeout(limit);
              limit = setTimeout(
                () => finish("Search timed out. Narrow the expression."),
                1800,
              );
              current.postMessage({
                query,
                word,
                regex,
                exact,
                files: files
                  .filter((f) => !path || f.path === path)
                  .map(({ path, code }) => ({ path, code })),
              } satisfies Search);
              break;
            case "RESULT":
              finish(data.matches);
              break;
            case "INVALID":
              finish("Invalid regular expression.");
              break;
          }
        };
      } catch {
        finish("Search unavailable.");
      }
    }, 160);
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, [query, path, files, word, regex, exact]);
  function reveal() {
    find("");
    requestAnimationFrame(() => {
      const selected = tree.current?.querySelector<HTMLElement>("[aria-pressed=true]");
      for (let p = selected?.parentElement; p && p !== tree.current; p = p.parentElement)
        if (p instanceof HTMLDetailsElement) p.open = true;
      selected?.scrollIntoView({ block: "nearest" });
    });
  }
  const found = filter
    ? files.filter((f) => f.path.toLowerCase().includes(filter.toLowerCase()))
    : [];
  const groups = Map.groupBy(typeof hits === "string" ? [] : hits, (h) => h.path);
  return (
    <section className="box stack source-side">
      <h2>Files</h2>
      <Input
        aria-label="Search filenames"
        placeholder="Find file · Ctrl P"
        value={filter}
        onChange={(e) => find(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && found[0]) {
            pick(found[0].path);
            find("");
          }
        }}
      />
      <div className="bar">
        {[true, false].map((value) => (
          <button
            key={String(value)}
            onClick={() =>
              tree.current?.querySelectorAll("details").forEach((d) => (d.open = value))
            }
          >
            {value ? "Expand" : "Collapse"}
          </button>
        ))}
        <button onClick={reveal}>Reveal</button>
      </div>
      <div ref={tree} className="max-h-60 overflow-auto" key={current}>
        {filter ? (
          found.map((f) => (
            <button
              className="row"
              key={f.path}
              onClick={() => {
                pick(f.path);
                find("");
              }}
            >
              {f.path}
            </button>
          ))
        ) : (
          <Branch folder={root} current={current} pick={pick} />
        )}
      </div>
      <h2>Search</h2>
      <div className="stack" onChange={() => set("Searching…")}>
        <Input
          aria-label="Search repository text"
          maxLength={120}
          placeholder="Text · Ctrl Shift F"
          value={query}
          onChange={(e) => write(e.target.value)}
        />
        <div className="bar">
          {(
            [
              ["Case", exact, matchCase],
              ["Word", word, whole],
              ["Regex", regex, pattern],
              ["Current file only", single, scope],
            ] as const
          ).map(([name, on, toggle]) => (
            <label key={name}>
              <input type="checkbox" checked={on} onChange={() => toggle(!on)} /> {name}
            </label>
          ))}
        </div>
      </div>
      {query &&
        (typeof hits === "string" ? (
          <p role="status">{hits}</p>
        ) : (
          <div className="max-h-72 overflow-auto">
            <p>{hits.length} matching lines (first 100)</p>
            {Array.from(groups, ([file, results]) => (
              <details key={file} open>
                <summary>{file}</summary>
                {results.map((h) => (
                  <button
                    className="row text-left"
                    key={h.line}
                    onClick={() => pick(file, h.line, h.column)}
                  >
                    {file}:{h.line} · {h.before}
                    <mark>{h.match}</mark>
                    {h.after}
                  </button>
                ))}
              </details>
            ))}
          </div>
        ))}
    </section>
  );
}
