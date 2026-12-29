"use client";
import { usePathname } from "next/navigation";
import { Session } from "./session";
import { useContext, useState, useEffect, useRef } from "react";
import Link from "next/link";
import { Database, Cloud, Ellipsis } from "lucide-react";
import { useAccount } from "@/features/account";
import { repository, A, type Revision, type SourceFile } from "@/analysis/sample/repository";
import { label, counts, analysisVersion, type CloudRow } from "@/lib/metadata";
import type { LocalRepository } from "@/storage/local";
import { cloud, cloudMessage, listCloud } from "./cloud";
import { Confirm, device, deviceError, removeLocal } from "./device";
import { RepositoryCard, type Shortcut } from "./repository-card";
import { Dialog, Dropdown } from "@/components/ui/interactive";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/display";
import { Input, Select } from "@/components/ui/fields";
import { globalPages, type ViewId, demoHref } from "./routes";
import type { Imported } from "@/storage/local";
import type { External } from "./cloud";
import type { Project } from "@/ingestion/analyze";
type Entry = { name: string; id: string; last: number; files: number } & (
  | { kind: "Imported"; record: Imported }
  | { kind: "Public"; record: External }
  | { kind: "Demo" }
  | { kind: "Local"; record: LocalRepository }
  | { kind: "Cloud"; record: CloudRow }
);
export const bundled: Entry = {
  kind: "Demo",
  name: repository.name,
  id: repository.id,
  last: 0,
  files: A.files.length,
};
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
  const [local, setLocal] = useState<LocalRepository[]>([]),
    [remote, setRemote] = useState<CloudRow[]>([]);
  const [localError, failLocal] = useState(""),
    [cloudError, failCloud] = useState("");
  const [version, bump] = useState(0);
  const ready = account.state !== "loading";
  const [linkError, linkFail] = useState("");
  const path = usePathname();
  const { picked, pick } = useContext(Session);
  useEffect(() => {
    if (!ready || !picked || path !== globalPages.repositories.href) return;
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
    void device(scope)
      .then(async (db) => {
        const rows = await db.listImports();
        if (active) setImports(rows);
        return db.listLocalRepositories();
      })
      .then((rows) => {
        if (active) {
          setLocal(rows);
          failLocal("");
        }
      })
      .catch(async (e) => {
        const message = await deviceError(e);
        if (active) {
          failLocal(message);
          setLocal([]);
        }
      });
    if (owner)
      void listCloud(owner)
        .then((rows) => {
          if (active) {
            setRemote(rows.filter((r) => r.source === "SAMPLE"));
            setExternal(rows.filter((r) => r.source === "PUBLIC_GITHUB"));
            failCloud("");
          }
        })
        .catch((e) => {
          if (active) {
            failCloud(cloudMessage(e));
            setRemote([]);
            setExternal([]);
          }
        });
    return () => {
      active = false;
      window.removeEventListener("focus", refresh);
    };
  }, [version, owner, scope, ready]);
  const entries: Entry[] = [
    bundled,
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
    ...local.map((record) => ({
      kind: "Local" as const,
      record,
      name: record.name,
      id: record.repo,
      last: record.lastOpenedAt,
      files: record.snapshots[0]?.fileCount ?? 0,
    })),
    ...remote.map((record) => ({
      kind: "Cloud" as const,
      record,
      id: record.id,
      name: record.name,
      last: record.lastOpenedAt ? Date.parse(record.lastOpenedAt) : 0,
      files: record.snapshots[0]?.fileCount ?? 0,
    })),
  ];
  return {
    entries,
    imports,
    external,
    opened,
    open,
    local,
    remote,
    scope,
    owner,
    ready,
    error: [localError, cloudError, linkError].filter(Boolean).join(" "),
    refresh: () => bump((x) => x + 1),
  };
}
type Catalog = ReturnType<typeof useCatalog>;
type Saved = Extract<Entry, { kind: "Cloud" | "Local" }>;
function Edit({
  catalog,
  item,
  kind,
  add,
}: {
  catalog: Catalog;
  item?: Saved;
  kind: "Local" | "Cloud";
  add?: Revision;
}) {
  const [open, toggle] = useState(false),
    [name, set] = useState(""),
    [busy, wait] = useState(false),
    [problem, fail] = useState("");
  const online = kind === "Cloud";
  const title = add
    ? "Save snapshot " + add
    : item
      ? "Rename"
      : online
        ? "Save cloud metadata"
        : "Save local copy";
  const revision = add ?? "A";
  const info = counts(repository.snapshots[revision]);
  async function commit() {
    const valid = label.safeParse(name);
    if (!valid.success) {
      fail(
        "Use a neutral label of 1–80 letters, numbers, spaces, parentheses or hyphens. Avoid secrets and paths.",
      );
      return;
    }
    wait(true);
    try {
      if (online && catalog.owner) {
        const path = item ? "repositories/" + item.id : "repositories";
        if (add)
          await cloud(catalog.owner, path + "/snapshots", "POST", {
            revision: add,
            approved: true,
          });
        else if (item)
          await cloud(catalog.owner, path, "PATCH", { name: valid.data, approved: true });
        else
          await cloud(catalog.owner, path, "POST", {
            name: valid.data,
            approved: true,
            revision,
          });
      } else if (!online) {
        const db = await device(catalog.scope);
        if (item) await db.updateLocalRepository(item.id, { name: valid.data });
        else await db.createLocalRepository(repository, valid.data);
      } else return;
      toggle(false);
      catalog.refresh();
    } catch (e) {
      fail(online ? cloudMessage(e) : await deviceError(e));
    } finally {
      wait(false);
    }
  }
  return (
    <Dialog
      trigger={
        <button className="pill" disabled={!catalog.ready}>
          {title}
        </button>
      }
      title={title}
      open={open}
      onOpenChange={(v) => {
        if (busy) return;
        if (v) {
          set(item?.name ?? (online ? "PaperTrade" : "PaperTrade copy"));
          fail("");
        }
        toggle(v);
      }}
      description={
        online
          ? item && !add
            ? "Approve the new public sample label for cloud storage."
            : "Store only the label, PaperTrade revision digest, branch, analysis version, language and counts in your account. No local content is sent."
          : item
            ? "Change the label in this browser only."
            : "Store PaperTrade A and B, source and analysis in this browser. Anyone with access to this profile may inspect it. Signing in keeps guest saves separate."
      }
    >
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          void commit();
        }}
      >
        {!add && (
          <label className="grid gap-2">
            Repository label
            <Input value={name} maxLength={80} onChange={(e) => set(e.target.value)} />
          </label>
        )}
        {online && (add || !item) && (
          <p>
            PaperTrade · main · {revision} · {analysisVersion}
            <br />
            {info.fileCount} files · {info.functionCount} functions · {info.symbolCount} symbols
            · {info.dependencyCount} relationships
            <br />
            {Object.entries(info.languages)
              .map(([key, n]) => key + " " + n)
              .join(" · ")}
          </p>
        )}
        {problem && <p role="alert">{problem}</p>}
        <Button type="submit" loading={busy}>
          {online ? "Approve and save" : item ? "Save label" : "Save in this browser"}
        </Button>
      </form>
    </Dialog>
  );
}
export function SaveActions({ catalog }: { catalog: Catalog }) {
  return (
    <div className="bar my-3">
      {!catalog.local.length && <Edit kind="Local" catalog={catalog} />}
      {catalog.owner && !catalog.remote.length && <Edit kind="Cloud" catalog={catalog} />}
    </div>
  );
}
function Inspector({ files }: { files: SourceFile[] }) {
  const [path, set] = useState(files[0]?.path);
  return (
    <div className="stack">
      <Select aria-label="Saved file" value={path} onChange={(e) => set(e.target.value)}>
        {files.map((f) => (
          <option key={f.id}>{f.path}</option>
        ))}
      </Select>
      <pre className="text-xs overflow-auto max-h-56">
        {files.find((f) => f.path === path)?.code}
      </pre>
    </div>
  );
}
function SampleCard({
  item,
  catalog,
  compact = false,
}: {
  item: Saved;
  catalog: Catalog;
  compact?: boolean;
}) {
  const [problem, fail] = useState("");
  const [opened, show] = useState<{ files?: SourceFile[]; rev: Revision; matching: boolean }>();
  const online = item.kind === "Cloud";
  const Icon = online ? Cloud : Database;
  const snapshots = item.record.snapshots;
  const available = catalog.local.find((r) => r.repo === repository.id)?.snapshots;
  const current =
    snapshots.length > 0 &&
    snapshots.every(
      (s) =>
        s.revision &&
        ("version" in s ? s.version : s.analysisVersion) === analysisVersion &&
        available?.some((x) => x.revision === s.revision && x.version === analysisVersion),
    );
  const source = current ? "Source available locally" : "Reimport required";
  async function act(action: "remove" | Revision) {
    fail("");
    try {
      const path = "repositories/" + item.id;
      if (online && catalog.owner)
        await cloud(
          catalog.owner,
          path,
          action === "remove" ? "DELETE" : "PATCH",
          action === "remove" ? undefined : { open: true },
        );
      else if (!online) {
        const db = await device(catalog.scope);
        if (action === "remove") await db.deleteLocalRepository(item.id);
        else await db.updateLocalRepository(item.id, { open: action });
      } else return;
      if (action !== "remove") {
        let files: SourceFile[] | undefined;
        if (current)
          files = (await (await device(catalog.scope)).getSnapshot(repository.id, action))
            .files;
        show({
          files,
          rev: action,
          matching:
            !!files &&
            JSON.stringify(files) === JSON.stringify(repository.snapshots[action].files),
        });
      }
      catalog.refresh();
    } catch (e) {
      fail(online ? cloudMessage(e) : await deviceError(e));
    }
  }
  return (
    <article className="box stack my-3">
      <h2 className="bar">
        <Icon size={17} className="text-primary" />
        {item.name}
        <Badge>{online ? "Cloud metadata only" : "Local repository"}</Badge>
      </h2>
      <p>
        {source} · {snapshots.length} saved {snapshots.length === 1 ? "snapshot" : "snapshots"}{" "}
        · {item.last ? "Last opened " + new Date(item.last).toLocaleString() : "Not opened yet"}
      </p>
      {item.kind === "Cloud" ? (
        item.record.snapshots.map((s) => (
          <p key={s.hash}>
            {s.revision ?? "Older revision"} · {s.fileCount} files · {s.functionCount} functions
            · {s.summary.symbolCount} symbols · {s.dependencyCount} relationships
          </p>
        ))
      ) : (
        <p>
          {item.record.snapshots
            .map(
              (s) =>
                s.revision +
                " · " +
                s.fileCount +
                " files" +
                (s.cached ? "" : " · Analysis cleared"),
            )
            .join(" / ")}
        </p>
      )}
      <div className="bar">
        {snapshots.map(
          (s) =>
            s.revision && (
              <button className="pill" key={s.revision} onClick={() => act(s.revision!)}>
                Open {s.revision}
              </button>
            ),
        )}
        {!compact && (
          <>
            <Edit kind={item.kind} item={item} catalog={catalog} />
            {online &&
              (["A", "B"] as const)
                .filter((r) => !snapshots.some((s) => s.revision === r))
                .map((r) => (
                  <Edit key={r} add={r} kind="Cloud" catalog={catalog} item={item} />
                ))}
            <Confirm
              label={online ? "Delete cloud metadata" : "Remove local copy"}
              description={
                online
                  ? "Delete " +
                    item.name +
                    " and " +
                    snapshots.length +
                    " cloud snapshot summaries. Local copies remain."
                  : removeLocal
              }
              action={() => act("remove")}
            />
          </>
        )}
      </div>
      {problem && <p role="alert">{problem}</p>}
      <Dialog
        open={!!opened}
        onOpenChange={(v) => {
          if (!v) show(undefined);
        }}
        title={item.name + " · " + (opened?.rev ?? "")}
        description={
          opened?.matching
            ? "Saved source matches the bundled demo. Tools use the bundled fixture."
            : online
              ? "Reimport required. Cloud metadata contains no source. Save a matching local PaperTrade copy in Repositories to inspect files."
              : "The saved files differ from the current bundled sample. Save a fresh copy to use the bundled tools."
        }
      >
        {opened?.files && <Inspector files={opened.files} />}
        {opened?.matching && (
          <Link
            className="button mt-4"
            data-variant="primary"
            href={demoHref() + (opened.rev === "B" ? "?v=B" : "")}
          >
            Explore bundled demo
          </Link>
        )}
      </Dialog>
    </article>
  );
}
export function Recent({ catalog }: { catalog: Catalog }) {
  const saved = catalog.entries
    .filter((entry) => entry.kind !== "Demo")
    .sort((a, b) => b.last - a.last);
  return (
    <>
      {catalog.error && <p role="alert">{catalog.error}</p>}
      {saved.map((item) => (
        <SavedCard key={item.kind + item.id} item={item} compact catalog={catalog} />
      ))}
    </>
  );
}
export function SavedCard({
  item,
  catalog,
  compact,
}: {
  item: Exclude<Entry, { kind: "Demo" }>;
  catalog: Catalog;
  compact?: boolean;
}) {
  const [problem, tell] = useState("");
  const [busy, setBusy] = useState(false);
  const details = useRef<HTMLDetailsElement>(null);
  if (item.kind === "Local" || item.kind === "Cloud")
    return <SampleCard item={item} catalog={catalog} compact={compact} />;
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
