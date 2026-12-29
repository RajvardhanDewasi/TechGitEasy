"use client";
import { useState, useEffect } from "react";
import { Confirmation } from "@/components/ui/interactive";
import { useAccount } from "@/features/account";
import type { StorageUsage } from "@/storage/local";

export async function device(scope: string) {
  const { localWorkspace } = await import("@/storage/local");
  return localWorkspace(scope);
}
export async function deviceError(error: unknown) {
  try {
    return (await import("@/storage/local")).storageMessage(error);
  } catch {
    return "Local storage could not load. Try refreshing.";
  }
}
export function Confirm({
  label,
  description,
  action,
}: {
  label: string;
  description: string;
  action: () => void;
}) {
  return (
    <Confirmation
      title={label + "?"}
      description={description}
      confirmLabel={label}
      trigger={<button className="pill">{label}</button>}
      onConfirm={action}
    />
  );
}
export const removeLocal =
  "This removes all local snapshots, saved source, analysis, saved documents and history. Cloud records stay available.";
function bytes(value?: number) {
  return value === undefined
    ? "unavailable"
    : value < 1024
      ? value + " B"
      : value < 1048576
        ? (value / 1024).toFixed(1) + " KB"
        : value < 1073741824
          ? (value / 1048576).toFixed(1) + " MB"
          : (value / 1073741824).toFixed(2) + " GB";
}

export function DeviceSettings() {
  const { scope, name, account } = useAccount();
  const [state, show] = useState<StorageUsage>();
  const [notice, tell] = useState("");
  const [version, reload] = useState(0);
  const ready = account.state !== "loading";
  useEffect(() => {
    let active = true;
    const recheck = () => reload((v) => v + 1);
    window.addEventListener("focus", recheck);
    if (ready)
      void device(scope)
        .then(async (db) => {
          const stats = await db.getStorageUsage();
          if (active) show(stats);
        })
        .catch(async (e) => {
          const message = await deviceError(e);
          if (active) {
            show(undefined);
            tell(message);
          }
        });
    return () => {
      window.removeEventListener("focus", recheck);
      active = false;
    };
  }, [scope, version, ready]);
  async function clear(target: "analysis" | "workspace", repo?: string) {
    try {
      const db = await device(scope);
      if (repo) await db.deleteLocalRepository(repo);
      else await db.clearLocalWorkspace(target);
      tell("Local data cleared.");
      reload((v) => v + 1);
    } catch (e) {
      tell(await deviceError(e));
    }
  }
  const s = state;
  return (
    <section>
      <div className="stack">
        <p>
          {name} · This browser profile. Anyone with device access may inspect saved data.
          Browser cleanup can erase it.
        </p>
        {s ? (
          <>
            <p>
              {s.imports.length} local {s.imports.length === 1 ? "repository" : "repositories"}{" "}
              · {s.imports.reduce((n, r) => n + r.history.length, 0)} saved snapshots
            </p>
            <p>
              Estimated site usage {bytes(s.usage)} · Quota {bytes(s.quota)}
            </p>
            {s.usage !== undefined && !!s.quota && (
              <meter
                aria-label="Estimated browser storage"
                min={0}
                max={s.quota}
                value={s.usage}
              />
            )}
            <p>
              Usage includes all site data in this browser. Counts and removal actions apply to
              this workspace only.
            </p>
            {s.imports.map((r) => (
              <div className="pref-row" key={r.repo}>
                {r.name}
                <Confirm
                  label="Delete local repository"
                  description={r.name + " · " + removeLocal}
                  action={() => clear("workspace", r.repo)}
                />
              </div>
            ))}

            <div>
              {s.categories.some((n) => !["files", "history"].includes(n)) && (
                <div className="pref-row">
                  <div>
                    Analysis cache
                    <p>
                      Remove analysis, coverage and cached answers. Keep saved source and
                      history.
                    </p>
                  </div>
                  <Confirm
                    label="Clear cached analysis"
                    description="Remove symbols, relationships, counts, coverage and cached answers. Keep source, saved documents and history."
                    action={() => clear("analysis")}
                  />
                </div>
              )}
            </div>
          </>
        ) : (
          !notice && <p>Checking browser storage…</p>
        )}
        {ready &&
          ((!s && !!notice) ||
            (s &&
              s.repositories.length +
                s.imports.length +
                s.snapshots +
                s.reports +
                s.categories.length >
                0)) && (
            <div className="pref-danger">
              <h3>Clear workspace data</h3>
              <p>
                Removes all local repositories, saved documents, analysis and history.
                Preferences and cloud metadata stay intact.
              </p>
              <Confirm
                label="Clear local workspace"
                description={
                  "Erase all saved repositories, snapshots, saved documents, caches and history for " +
                  name +
                  " in this browser. Interface preferences and cloud records stay unchanged."
                }
                action={() => clear("workspace")}
              />
            </div>
          )}
        <p role="status">{notice}</p>
      </div>
    </section>
  );
}
