"use client";
import { usePathname } from "next/navigation";
import { Session } from "./session";
import { useContext, useState, useEffect, useRef } from "react";

import { Ellipsis } from "lucide-react";
import { useAccount } from "@/features/account";

import { cloud, cloudMessage, listCloud } from "./cloud";
import { Confirm, device, deviceError, removeLocal } from "./device";
import { RepositoryCard, type Shortcut } from "./repository-card";
import { Dropdown } from "@/components/ui/interactive";
import { Button } from "@/components/ui/button";

import { globalPages, type ViewId } from "./routes";
import type { Imported } from "@/storage/local";
import type { External } from "./cloud";
import type { Project } from "@/ingestion/analyze";
type Entry = { name: string; id: string; last: number; files: number } & (
  { kind: "Imported"; record: Imported } | { kind: "Public"; record: External }
);

export function useCatalog() {
  const { user, scope, account } = useAccount();
  const owner = user?.id;
  const [imports, setImports] = useState<Imported[]>([]),
    [external, setExternal] = useState<External[]>([]),
    [opened, open] = useState<
      Project & {
        analyzeOnOpen?: boolean;
        tool?: ViewId;
        selection?: string;
        displayName?: string;
        sourceLink?: number[];
        mapLink?: { node: string; completed: number };
      }
    >();
  const [loaded, loadedState] = useState(false);
  const [localError, failLocal] = useState(""),
    [cloudError, failCloud] = useState("");
  const [version, bump] = useState(0);
  const ready = account.state !== "loading";
  const [linkError, linkFail] = useState("");
  const path = usePathname();
  const { picked, pick } = useContext(Session);
  // Only resume a saved selection on its own history entry. Never put paths or source in the URL.
  const restored = useRef(false);
  useEffect(() => {
    if (!loaded || restored.current) return;
    restored.current = true;
    if (picked || opened || location.hash) return;
    const ref = history.state?.tgeSelection;
    const row = imports.find(
      (r) => r.repo === ref?.repo && r.history.some((h) => h.snapshot === ref.snapshot),
    );
    if (row && ref.scope === scope && ref.path === path)
      pick({ scope, repo: row.repo, snapshot: ref.snapshot, name: row.name });
  }, [loaded, imports, picked, opened, path, pick, scope]);
  useEffect(() => {
    if (!opened || location.hash) return;
    const { repo, snapshot } = opened.meta;
    history.replaceState(
      { ...history.state, tgeSelection: { scope, repo, snapshot, path } },
      "",
    );
  }, [opened, path, scope]);

  useEffect(() => {
    if (
      !ready ||
      !picked ||
      (path !== globalPages.repositories.href && path !== globalPages.dashboard.href)
    )
      return;
    let active = true;
    async function load(entry: NonNullable<typeof picked>) {
      try {
        if (scope !== entry.scope) return;
        const project = await (await device(scope)).openImport(entry.repo, entry.snapshot);
        if (!active) return;
        if (/^#(map|code)=/.test(location.hash))
          history.replaceState(history.state, "", location.pathname);
        linkFail("");
        open({
          ...project,
          selection: crypto.randomUUID(),
          displayName: entry.name,
          tool: entry.tool,
          analyzeOnOpen: !!entry.tool && entry.tool !== "overview" && entry.tool !== "code",
        });
      } catch (error) {
        const message = await deviceError(error);
        if (active) linkFail(message);
      } finally {
        if (active) pick();
      }
    }
    void load(picked);
    return () => {
      active = false;
    };
  }, [path, pick, picked, ready, scope]);
  useEffect(() => {
    if (!ready) return;
    let id = 0;
    async function follow() {
      const seq = ++id;
      const match = /^#map=([a-f0-9-]{36})\.([nd]\d+)$/.exec(location.hash);
      const source = /^#code=([a-f0-9-]{36})\.(\d{1,6})\.(\d{1,8})\.(\d{1,8})$/.exec(
        location.hash,
      );
      if (!match && !source) return;
      try {
        const db = await device(scope),
          ref = source ? await db.editorLink(source[1]!) : await db.mapLink(match![1]!);
        if (!ref) throw Error();
        const project = await db.openImport(ref.repo, ref.snapshot);
        if (seq === id) {
          linkFail("");
          if (source) open({ ...project, sourceLink: source.slice(2).map(Number) });
          else if (match && "completed" in ref && typeof ref.completed === "number")
            open({ ...project, mapLink: { node: match[2]!, completed: ref.completed } });
        }
      } catch {
        if (seq === id)
          linkFail("This local link is unavailable in the current browser profile or account.");
      }
    }
    void follow();
    window.addEventListener("hashchange", follow);
    return () => {
      id++;
      window.removeEventListener("hashchange", follow);
    };
  }, [ready, scope]);
  useEffect(() => {
    let active = true;
    if (!ready) return;
    const refresh = () => bump((x) => x + 1);
    window.addEventListener("focus", refresh);
    const localTask = device(scope)
      .then((db) => db.listImports())
      .then((rows) => {
        if (active) {
          setImports(rows.filter((row) => row.history.length > 0));
          failLocal("");
        }
      })
      .catch(async (e) => {
        const message = await deviceError(e);
        if (active) {
          failLocal(message);
          setImports([]);
        }
      });
    const cloudTask = owner
      ? listCloud(owner)
          .then((rows) => {
            if (active) {
              setExternal(rows.filter((r) => r.source === "PUBLIC_GITHUB"));
              failCloud("");
            }
          })
          .catch((e) => {
            if (active) {
              failCloud(cloudMessage(e));

              setExternal([]);
            }
          })
      : undefined;
    void Promise.all([localTask, cloudTask]).then(() => {
      if (active) loadedState(true);
    });
    return () => {
      active = false;
      window.removeEventListener("focus", refresh);
    };
  }, [version, owner, scope, ready]);
  const entries: Entry[] = [
    ...imports.map((record) => ({
      kind: "Imported" as const,
      record,
      id: record.repo,
      name: record.name,
      files: record.history[0]!.accepted,
      last: record.lastOpenedAt,
    })),
    ...external.map((record) => ({
      kind: "Public" as const,
      record,
      id: record.id,
      name: record.name,
      files: record.snapshots[0]!.fileCount,
      last: record.lastOpenedAt ? Date.parse(record.lastOpenedAt) : 0,
    })),
  ];
  return {
    entries,
    imports,
    external,
    opened,
    loaded,
    open: (project: typeof opened) => {
      if (!project) history.replaceState({ ...history.state, tgeSelection: null }, "");
      open(project);
    },
    scope,
    owner,
    ready,
    error: [localError, cloudError, linkError].filter(Boolean).join(" "),
    refresh: () => bump((x) => x + 1),
  };
}
type Catalog = ReturnType<typeof useCatalog>;
export function Recent({ catalog }: { catalog: Catalog }) {
  const saved = catalog.entries
    .filter((e) => e.last > 0)
    .sort((a, b) => b.last - a.last)
    .slice(0, 5);
  return (
    <>
      {catalog.error && <p role="alert">{catalog.error}</p>}
      {saved.map((item) => (
        <SavedCard key={item.kind + item.id} item={item} catalog={catalog} />
      ))}
    </>
  );
}
export function SavedCard({ item, catalog }: { item: Entry; catalog: Catalog }) {
  const [problem, tell] = useState("");
  const [busy, setBusy] = useState(false);
  const details = useRef<HTMLDetailsElement>(null);

  const local = item.kind === "Imported" ? item.record : undefined;
  const remote = item.kind === "Public" ? item.record : undefined;

  const match = remote
    ? catalog.imports.find((r) =>
        r.history.some(
          (h) =>
            h.manifest === remote.snapshots[0]!.hash &&
            h.origin.source === "GitHub" &&
            h.origin.url === remote.githubUrl &&
            remote.snapshots[0]!.analysisVersion === "reported-" + h.origin.commit,
        ),
      )
    : undefined;
  const history =
    local?.history ??
    match?.history.filter(
      (h) =>
        h.manifest === remote?.snapshots[0]!.hash &&
        h.origin.source === "GitHub" &&
        remote.snapshots[0]!.analysisVersion === "reported-" + h.origin.commit,
    ) ??
    [];
  const head = history[0];
  function manage() {
    if (details.current) {
      details.current.open = true;
      details.current.querySelector("summary")?.focus();
    }
  }
  async function act(
    action: "open" | "delete" | "rename" | "analyze",
    snapshot?: string,
    tool?: Shortcut,
  ) {
    if (busy) return;
    setBusy(true);
    tell("");
    try {
      const name =
        action === "rename" ? window.prompt("New repository label", item.name) : null;
      if (action === "rename" && !name) return;
      if (remote && catalog.owner) {
        await cloud(
          catalog.owner,
          "repositories/" + item.id,
          action === "delete" ? "DELETE" : "PATCH",
          action === "delete" ? undefined : name ? { name, approved: true } : { open: true },
        );
      }
      if (local || match) {
        const db = await device(catalog.scope);
        if (snapshot)
          catalog.open({
            ...(await db.openImport((local ?? match)!.repo, snapshot)),
            displayName: item.name,
            analyzeOnOpen: action === "analyze",
            tool,
          });
        else if (local && name) await db.renameImport(item.id, name);
        else if (local && action === "delete") await db.deleteLocalRepository(item.id);
      }
      catalog.refresh();
    } catch (e) {
      tell(remote ? cloudMessage(e) : await deviceError(e));
    } finally {
      setBusy(false);
    }
  }
  const synced =
    head?.origin.source === "GitHub" &&
    catalog.external.some(
      (x) =>
        x.snapshots[0]?.hash === head.manifest &&
        head.origin.source === "GitHub" &&
        x.githubUrl === head.origin.url &&
        x.snapshots[0]!.analysisVersion === "reported-" + head.origin.commit,
    );
  const description = remote
    ? remote.githubUrl +
      " · User-reported · " +
      (match ? "Source available locally" : "Reimport required")
    : head
      ? head.stack.length
        ? "Detected " +
          new Intl.ListFormat("en").format(head.stack.slice(0, 3)) +
          " in this snapshot."
        : "Local snapshot from " + head.origin.source + "."
      : "Source unavailable";
  return (
    <RepositoryCard
      name={item.name}
      description={description}
      busy={busy}
      status={
        remote
          ? "GitHub metadata"
          : head?.origin.source +
            " · " +
            (head?.partial
              ? "Partial import"
              : local?.analysisCached
                ? "Analysis cached"
                : "Saved locally")
      }
      metadataOnly={!head}
      partial={head?.partial}
      tags={head ? [head.primary, ...head.stack].filter((t) => t !== "Unknown") : []}
      files={item.files}
      branch={head?.origin.source === "GitHub" ? head.origin.branch : undefined}
      bytes={head?.bytes}
      snapshots={local?.history.length ?? remote?.snapshots.length ?? 0}
      last={item.last}
      time={head?.time}
      menu={
        <Dropdown
          trigger={
            <Button
              aria-label={item.name + " actions"}
              disabled={busy}
              iconOnly
              variant="outline"
            >
              <Ellipsis size={16} />
            </Button>
          }
          items={[
            ...(head
              ? [{ label: "Open analysis", action: () => void act("analyze", head.snapshot) }]
              : []),
            { label: "Rename", action: () => void act("rename") },
            {
              label: "Manage snapshots and storage",
              action: () => requestAnimationFrame(manage),
            },
          ]}
        />
      }
      open={
        head
          ? (tool) =>
              void act(tool && tool !== "code" ? "analyze" : "open", head.snapshot, tool)
          : undefined
      }
    >
      <details ref={details}>
        <summary>Repository details</summary>
        <div className="stack pt-2">
          {head && (
            <p>
              {synced ? "Metadata saved" : "Local copy"} · {head.bytes.toLocaleString()} bytes ·
              Imported {new Date(head.time).toLocaleString()}
            </p>
          )}
          {history.map((h, i) => (
            <button
              className="pill"
              disabled={busy}
              key={h.snapshot}
              onClick={() => act("open", h.snapshot)}
            >
              {i ? "Open older snapshot" : "Open latest snapshot"} · {h.snapshot.slice(0, 10)} ·{" "}
              {new Date(h.time).toLocaleString()}
            </button>
          ))}
          <div className="bar">
            <Confirm
              label={remote ? "Delete cloud metadata" : "Remove local copy"}
              description={remote ? "Delete this public summary only." : removeLocal}
              action={() => act("delete")}
            />
          </div>
        </div>
      </details>
      {problem && <p role="alert">{problem}</p>}
    </RepositoryCard>
  );
}
