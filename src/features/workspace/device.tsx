"use client";
import { useState, useEffect } from "react";
import { Confirmation } from "@/components/ui/interactive";
import { useAccount } from "@/features/account";
import type { StorageUsage } from "@/storage/local";
import { download } from "./tools";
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
  "This removes all local snapshots, saved source, analysis, reports and history. The demo and cloud data stay available.";
function bytes(value?: number) {
  return value === undefined ? "unavailable" : value.toLocaleString() + " bytes";
}
type Reports = Awaited<ReturnType<Awaited<ReturnType<typeof device>>["getReports"]>>;
export function DeviceSettings() {
  const { scope, name, account } = useAccount();
  const [state, show] = useState<{ stats: StorageUsage; reports: Reports }>();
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
          const stats = await db.getStorageUsage(),
            reports = await db.getReports();
          if (active) show({ stats, reports });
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
  async function clear(target: "analysis" | "reports" | "workspace", repo?: string) {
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
  const s = state?.stats;
  return (
    <section className="ws-setting">
      <h2>Local storage</h2>
      <div className="stack">
        <p>
          {name} · This browser profile. Anyone with device access may inspect saved data.
          Browser cleanup can erase it.
        </p>
        {s ? (
          <>
            <p>
              {s.repositories.length + s.imports.length} local{" "}
              {s.repositories.length + s.imports.length === 1 ? "repository" : "repositories"} ·{" "}
              {s.snapshots} saved snapshots · {s.reports} saved{" "}
              {s.reports === 1 ? "report" : "reports"}
            </p>
            <p>
              Estimated site usage {bytes(s.usage)} · Quota {bytes(s.quota)}
            </p>
            <p>Cached categories · {s.categories.join(", ") || "None"}</p>
            {[...s.repositories, ...s.imports].map((r) => (
              <div className="bar" key={r.repo}>
                {r.name}
                <Confirm
                  label="Delete local repository"
                  description={removeLocal}
                  action={() => clear("workspace", r.repo)}
                />
              </div>
            ))}
            {state.reports.map((r) => (
              <button
                key={r.id}
                className="jump"
                onClick={() => download("report-" + r.revision + ".md", r.markdown)}
              >
                Download {r.title} · {r.revision}
              </button>
            ))}
            <div className="bar">
              {s.categories.some((n) => !["files", "history"].includes(n)) && (
                <Confirm
                  label="Clear cached analysis"
                  description="Remove symbols, relationships, counts, coverage and cached answers. Keep source, reports and history."
                  action={() => clear("analysis")}
                />
              )}
              {!!s.reports && (
                <Confirm
                  label="Clear local reports"
                  description="Remove saved report copies from this partition. Downloads remain on disk."
                  action={() => clear("reports")}
                />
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
            <Confirm
              label="Clear local workspace"
              description={
                "Erase all saved repositories, snapshots, reports, caches and history for " +
                name +
                " in this browser. Interface preferences and cloud records stay unchanged."
              }
              action={() => clear("workspace")}
            />
          )}
        <p role="status">{notice}</p>
      </div>
    </section>
  );
}
export function SaveReport({
  rev,
  title,
  markdown,
}: {
  rev: "A" | "B";
  title: string;
  markdown: string;
}) {
  const { scope, account } = useAccount();
  const [notice, tell] = useState("");
  async function save() {
    try {
      const db = await device(scope);
      if (!(await db.listLocalRepositories()).some((r) => r.repo === "papertrade")) {
        tell("Save a local copy of PaperTrade in Repositories first.");
        return;
      }
      await db.saveReport("papertrade", rev, title, markdown);
      tell("Saved in this browser. Download from Settings.");
    } catch (e) {
      tell(await deviceError(e));
    }
  }
  return (
    <div className="mt-3">
      <button disabled={account.state === "loading"} className="pill" onClick={save}>
        Save report to local copy
      </button>
      <p role="status">{notice}</p>
    </div>
  );
}
