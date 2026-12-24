"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { Database, Cloud } from "lucide-react";
import { useAccount } from "@/features/account";
import { repository, A, type Revision, type SourceFile } from "@/analysis/sample/repository";
import { label, counts, analysisVersion, type CloudRow } from "@/lib/metadata";
import type { LocalRepository } from "@/storage/local";
import { cloud, cloudMessage, listCloud } from "./cloud";
import { Confirm, device, deviceError, removeLocal } from "./device";
import { Dialog } from "@/components/ui/interactive";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/display";
import { Input, Select } from "@/components/ui/fields";
import { demoHref } from "./routes";
type Entry = { name: string; id: string; last: number; files: number } & (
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
  const [local, setLocal] = useState<LocalRepository[]>([]),
    [remote, setRemote] = useState<CloudRow[]>([]);
  const [localError, failLocal] = useState(""),
    [cloudError, failCloud] = useState("");
  const [version, bump] = useState(0);
  const ready = account.state !== "loading";
  useEffect(() => {
    let active = true;
    if (!ready) return;
    const refresh = () => bump((x) => x + 1);
    window.addEventListener("focus", refresh);
    void device(scope)
      .then((db) => db.listLocalRepositories())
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
            setRemote(rows);
            failCloud("");
          }
        })
        .catch((e) => {
          if (active) {
            failCloud(cloudMessage(e));
            setRemote([]);
          }
        });
    return () => {
      active = false;
      window.removeEventListener("focus", refresh);
    };
  }, [version, owner, scope, ready]);
  const entries: Entry[] = [
    bundled,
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
    local,
    remote,
    scope,
    owner,
    ready,
    error: [localError, cloudError].filter(Boolean).join(" "),
    refresh: () => bump((x) => x + 1),
  };
}
type Catalog = ReturnType<typeof useCatalog>;
type Saved = Exclude<Entry, { kind: "Demo" }>;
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
export function SavedCard({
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
export function Recent() {
  const catalog = useCatalog();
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
