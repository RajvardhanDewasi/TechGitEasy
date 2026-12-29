import { useEffect, useMemo, useState } from "react";
import { roadmap } from "@/analysis/evolution";
import type { Version } from "@/analysis/revisions";
import type { Span } from "@/analysis/semantic/model";
import { Rows } from "./semantic";
import { device } from "./device";
import { useAccount } from "@/features/account";
const session = new WeakMap<Version["r"], string[]>();
export default function Reading({
  current,
  saved,
  go,
}: {
  current: Version;
  saved: boolean;
  go: (at: Span) => void;
}) {
  const { scope } = useAccount(),
    { r } = current;
  const items = useMemo(() => roadmap(current), [current]);
  const [done, set] = useState(session.get(r) ?? []),
    [message, say] = useState("");
  useEffect(() => {
    let active = true;
    if (saved && !session.has(r))
      void device(scope)
        .then((db) => db.reading(r))
        .then((paths) => {
          if (active && !session.has(r)) set(paths);
        })
        .catch(() => say("History unavailable."));
    return () => {
      active = false;
    };
  }, [scope, r, saved]);
  function update(paths: string[]) {
    set(paths);
    session.set(r, paths);
    say("In memory.");
  }
  return (
    <div className="stack">
      <p>
        Read entry points first, then central modules and their dependencies. Static evidence
        only. Follow each link to verify the source.
      </p>
      {!items.length && (
        <p>
          No supported reading paths found. Check the accepted files and analysis diagnostics.
        </p>
      )}
      <progress
        className="w-full accent-emerald-600"
        value={done.length}
        max={items.length || 1}
      />
      <p>
        {done.length} / {items.length} reviewed · {message}
      </p>
      <div className="bar">
        <button className="pill" onClick={() => update([])}>
          Reset progress
        </button>
        {saved && (
          <button
            className="pill"
            onClick={async () => {
              try {
                await (await device(scope)).reading(r, done);
                say("Saved on device.");
              } catch {
                say("Save failed.");
              }
            }}
          >
            Save reading progress
          </button>
        )}
      </div>
      <Rows
        items={items.map((x, i) => ({ ...x, i }))}
        render={({ at, reason, i }) => (
          <div className="bar">
            <input
              type="checkbox"
              aria-label={"Reviewed " + at.path}
              checked={done.includes(at.path)}
              onChange={(e) =>
                update(
                  e.target.checked ? [...done, at.path] : done.filter((x) => x !== at.path),
                )
              }
            />
            <button className="jump" onClick={() => go(at)}>
              {i + 1}. {at.path}:{at.line}
            </button>
            <span>{reason}</span>
          </div>
        )}
      />
    </div>
  );
}
