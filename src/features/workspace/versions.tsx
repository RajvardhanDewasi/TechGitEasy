import Comparison from "./comparison";
import { useEffect, useState } from "react";
import type { Version } from "@/analysis/revisions";
import type { Evolution } from "@/analysis/evolution";
import type { Source } from "@/workers/revisions.worker";
import { device } from "./device";
import { useAccount } from "@/features/account";
import { Rows } from "./semantic";
import { useRevisionJob } from "./revision-job";
type Item = { name: string; source: Source };
export default function Versions({
  current,
  open,
  all,
}: {
  all?: boolean;
  current: Version;
  open: (v: Version) => void;
}) {
  const { scope } = useAccount(),
    { r, project } = current,
    origin = project.meta.origin;
  const [items, set] = useState<Item[]>([]),
    [a, left] = useState(0),
    [b, right] = useState(0),
    [result, show] = useState<Evolution>(),
    [play, toggle] = useState(false),
    [page, more] = useState(1),
    [choices, offer] = useState<{ sha: string; date?: string }[]>([]),
    [error, warn] = useState("");
  const { busy, start, message, cancel } = useRevisionJob();
  useEffect(() => {
    let live = true;
    device(scope)
      .then((db) => db.listImports())
      .then((imports) => {
        if (!live) return;
        const list: Item[] = imports
          .filter((x) => all || x.repo === r.repo)
          .flatMap((x) =>
            x.history
              .slice()
              .reverse()
              .filter((h) => h.snapshot !== r.snapshot || x.repo !== r.repo)
              .map((h) => ({
                name:
                  x.name +
                  " · " +
                  new Date(h.time).toLocaleString() +
                  " · " +
                  h.snapshot.slice(0, 12),
                source: { kind: "local" as const, repo: x.repo, snapshot: h.snapshot, scope },
              })),
          );
        right(list.length);
        set([
          ...list,
          {
            name: "Current · " + r.repo + " · " + r.snapshot.slice(0, 12),
            source: { kind: "active", value: { project, r } },
          },
        ]);
      })
      .catch(() => {
        if (!live) return;
        warn("Saved history unavailable.");
        set([{ name: "Current", source: { kind: "active", value: { project, r } } }]);
      });
    return () => {
      live = false;
    };
  }, [project, r, scope, all]);
  function compare(i: number, j: number) {
    const first = items[i],
      last = items[j];
    if (!first || !last) return;
    show(undefined);
    left(i);
    right(j);
    start({ kind: "evolve", left: first.source, right: last.source }, (m) => {
      if (m.kind === "evolve") show(m.result);
    });
  }
  useEffect(() => {
    if (!play || busy) return;
    const id = setTimeout(() => {
      if (b + 1 >= items.length || message) {
        toggle(false);
        return;
      }
      compare(b, b + 1);
    }, 1600);
    return () => clearTimeout(id);
  });
  function load(source: Source, visit = false) {
    warn("");
    start({ kind: "open", source }, (m) => {
      if (m.kind !== "open") return;
      if (visit) {
        open(m.value);
        return;
      }
      const value = m.value;
      if (
        items.some(
          (i) => i.source.kind === "active" && i.source.value.r.snapshot === value.r.snapshot,
        )
      ) {
        warn("Revision already loaded.");
        return;
      }
      set([
        {
          name: "Commit · " + value.r.snapshot.slice(0, 12),
          source: { kind: "active", value },
        },
        ...items,
      ]);
      left(0);
      right(b + 1);
      show(undefined);
    });
  }
  return (
    <div className="stack">
      {all ? (
        <p>
          Select any two saved snapshots or the current project. A comparison is local and does
          not fetch missing versions.
        </p>
      ) : (
        <p>
          Saved snapshots in import order, current snapshot last. Up to four fetched commits are
          prepended in memory. Playback compares adjacent entries.
        </p>
      )}
      {!all && origin.source === "GitHub" && (
        <details>
          <summary>Public GitHub history</summary>
          <button
            className="pill"
            disabled={busy || play || !page}
            onClick={() =>
              start({ kind: "history", url: origin.url, sha: origin.commit, page }, (m) => {
                if (m.kind === "history") {
                  offer([...choices, ...m.commits]);
                  more(m.commits.length === 30 && page < 100 ? page + 1 : 0);
                }
              })
            }
          >
            Load commit page
          </button>
          <Rows
            items={choices}
            render={(c) => (
              <button
                className="jump"
                disabled={
                  busy ||
                  play ||
                  items.filter((item) => item.source.kind === "active").length >= 5
                }
                onClick={() => load({ kind: "remote", url: origin.url, sha: c.sha })}
              >
                Fetch {c.sha.slice(0, 12)} · {c.date}
              </button>
            )}
          />
        </details>
      )}
      <div className="bar">
        {(all ? ["Left", "Right"] : ["Earlier", "Later"]).map((label, i) => (
          <label key={label}>
            {label}{" "}
            <select
              className="pill max-w-full"
              value={i ? b : a}
              disabled={busy || play}
              onChange={(e) => {
                (i ? right : left)(Number(e.target.value));
                show(undefined);
              }}
            >
              {items.map((x, k) => (
                <option key={k} value={k}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
        ))}
        <button
          className="pill"
          disabled={busy || play || a === b}
          onClick={() => compare(a, b)}
        >
          Compare architecture
        </button>
        {!all && (
          <button
            className="pill"
            disabled={items.length < 2 || (busy && !play)}
            onClick={() => {
              if (!play) compare(0, 1);
              toggle(!play);
            }}
          >
            {play ? "Pause timeline" : "Play timeline"}
          </button>
        )}
        {busy && (
          <button
            className="pill"
            onClick={() => {
              toggle(false);
              cancel();
            }}
          >
            Cancel
          </button>
        )}
      </div>
      {!all && items.length > 0 && (
        <>
          <input
            type="range"
            className="w-full accent-emerald-600"
            aria-label="Timeline position"
            min={0}
            max={items.length - 1}
            value={b}
            disabled={busy || play}
            onChange={(e) => {
              right(Number(e.target.value));
              show(undefined);
            }}
          />
          <div className="bar">
            Inspect in memory{" "}
            {items.map((x, i) => (
              <button
                className="pill"
                key={i}
                aria-pressed={i === b}
                disabled={busy || play}
                onClick={() => load(x.source, true)}
              >
                {x.name}
              </button>
            ))}
          </div>
        </>
      )}
      {items.length < 2 && (
        <p>Save another snapshot of this repository or load a public revision.</p>
      )}
      <p role="status">{message || error}</p>
      {result && (
        <>
          {all && <Comparison data={result} />}
          <p className="break-all">
            {result.left.snapshot} ({result.left.status}) → {result.right.snapshot} (
            {result.right.status})
          </p>
          <div className="grid gap-2 sm:grid-cols-3">
            {Object.entries(result.left.metrics).map(([key, v]) => {
              const n = result.right.metrics[key]!;
              return (
                <div key={key} className="box">
                  <strong>{key}</strong> · {v} → {n} ({n > v ? "+" : ""}
                  {n - v})
                  <meter
                    aria-label={key + " left"}
                    className="block w-full"
                    value={v}
                    max={Math.max(1, v, n)}
                  />
                  <meter
                    aria-label={key + " right"}
                    className="block w-full"
                    value={n}
                    max={Math.max(1, v, n)}
                  />
                </div>
              );
            })}
          </div>
          {[
            ["Nodes", result.nodes],
            ["Edges", result.edges],
          ].map(([name, changes]) => (
            <div key={String(name)} className="grid gap-2 md:grid-cols-3">
              {Object.entries(changes as Evolution["nodes"]).map(([kind, list]) => (
                <section
                  key={kind}
                  className={
                    "box border-t-4 " +
                    (kind === "added"
                      ? "border-emerald-500"
                      : kind === "removed"
                        ? "border-rose-500"
                        : "border-amber-500")
                  }
                >
                  <h3>
                    {String(name)} {kind} · {list.length}
                  </h3>
                  <Rows items={list} render={(v) => <p>{v}</p>} />
                </section>
              ))}
            </div>
          ))}
          {["introduced", "resolved"].map((text, i) => {
            const values = i ? result.resolved : result.introduced;
            return (
              <section key={text}>
                <h3>
                  Import cycles {text} · {values.length}
                </h3>
                <Rows items={values} render={(v) => <p>{v}</p>} />
              </section>
            );
          })}
        </>
      )}
    </div>
  );
}
