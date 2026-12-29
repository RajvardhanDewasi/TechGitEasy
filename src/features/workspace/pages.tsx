"use client";
import { useState } from "react";
import Link from "next/link";
import { FolderGit2, LayoutGrid, List, Upload, GitBranch } from "lucide-react";
import { Button } from "@/components/ui/button";

import { SearchInput, Select } from "@/components/ui/fields";
import { globalPages } from "./routes";
import { Inspect } from "./inspect";
import { Recent, useCatalog, SavedCard } from "./catalog";
import { PageHeader, ImportLink } from "./common";
export { ImportPage } from "./importer";

function Start() {
  return (
    <section className="box stack items-center text-center py-12">
      <FolderGit2 className="text-primary" size={38} />
      <h2>Your workspace is ready.</h2>
      <p className="max-w-md">
        Import your first repository to explore its architecture, understand dependencies and
        analyze code changes.
      </p>
      <div className="bar justify-center">
        <Link className="button" data-variant="primary" href={globalPages.import.href}>
          <GitBranch size={16} />
          Import GitHub Repository
        </Link>
        <Link
          className="button"
          data-variant="outline"
          href={globalPages.import.href + "?source=zip"}
        >
          <Upload size={16} />
          Upload ZIP
        </Link>
      </div>
      <p className="text-sm">No account required. ZIP files stay in this browser.</p>
    </section>
  );
}
export function Dashboard() {
  const catalog = useCatalog();

  if (catalog.opened)
    return (
      <Inspect
        key={JSON.stringify([
          catalog.opened.meta.repo,
          catalog.opened.meta.snapshot,
          catalog.opened.selection,
          catalog.opened.mapLink,
          catalog.opened.sourceLink,
        ])}
        returnLabel="dashboard"
        mapLink={catalog.opened.mapLink}
        sourceLink={catalog.opened.sourceLink}
        auto={catalog.opened.analyzeOnOpen}
        displayName={catalog.opened.displayName}
        initialTool={catalog.opened.tool}
        project={catalog.opened}
        close={() => {
          if (/^#(map|code)=/.test(location.hash))
            history.replaceState(history.state, "", location.pathname);
          catalog.open(undefined);
          catalog.refresh();
        }}
      />
    );
  return (
    <div className="ws-page lab">
      <PageHeader
        page={globalPages.dashboard}
        back={{ href: "/", label: "home" }}
        description="Resume a repository, explore its architecture or trace a change."
      >
        {catalog.entries.length > 0 && <ImportLink />}
      </PageHeader>
      {!catalog.loaded ? (
        <p role="status">Loading repositories…</p>
      ) : catalog.entries.length ? (
        <>
          <div className="metrics">
            {[
              ["Local repositories", catalog.imports.length],
              [
                "Saved snapshots",
                catalog.imports.reduce((sum, row) => sum + row.history.length, 0),
              ],
              ["Cloud records", catalog.external.length],
            ].map(([name, value]) => (
              <Link href={globalPages.repositories.href} key={name}>
                <strong>{value}</strong>
                {name}
              </Link>
            ))}
          </div>
          <div className="bar spread">
            <h2>Recently opened</h2>
            <Link href={globalPages.repositories.href} className="jump">
              Manage repositories →
            </Link>
          </div>
          <Recent catalog={catalog} />
          {!catalog.entries.some((e) => e.last > 0) && (
            <p>Open a saved repository to see recent activity here.</p>
          )}
        </>
      ) : catalog.error ? (
        <p role="alert">
          {catalog.error}{" "}
          <button className="pill" onClick={catalog.refresh}>
            Retry
          </button>{" "}
          <ImportLink />
        </p>
      ) : (
        <Start />
      )}
    </div>
  );
}
export function Repositories() {
  const [q, search] = useState(""),
    [type, filter] = useState("All types"),
    [sort, order] = useState("Name A–Z"),
    [grid, layout] = useState(false);
  const catalog = useCatalog();
  const results = catalog.entries
    .filter(
      (r) =>
        (type === "All types" || type === (r.kind === "Imported" ? "Local" : "Cloud")) &&
        [
          r.name,
          r.kind,
          ...(r.kind === "Imported"
            ? [r.record.history[0]?.primary, ...r.record.history[0]!.stack]
            : [r.record.githubUrl]),
        ]
          .join(" ")
          .toLowerCase()
          .includes(q.trim().toLowerCase()),
    )
    .sort((a, b) =>
      sort === "Most files"
        ? b.files - a.files
        : sort === "Recently opened"
          ? b.last - a.last
          : a.name.localeCompare(b.name) * (sort === "Name A–Z" ? 1 : -1),
    );
  if (catalog.opened)
    return (
      <Inspect
        key={JSON.stringify([
          catalog.opened.meta.repo,
          catalog.opened.meta.snapshot,
          catalog.opened.selection,
          catalog.opened.mapLink,
          catalog.opened.sourceLink,
        ])}
        mapLink={catalog.opened.mapLink}
        sourceLink={catalog.opened.sourceLink}
        auto={catalog.opened.analyzeOnOpen}
        displayName={catalog.opened.displayName}
        initialTool={catalog.opened.tool}
        project={catalog.opened}
        close={() => {
          if (/^#(map|code)=/.test(location.hash))
            history.replaceState(history.state, "", location.pathname);
          catalog.open(undefined);
          catalog.refresh();
        }}
      />
    );
  return (
    <div className="ws-page lab">
      <PageHeader
        page={globalPages.repositories}
        description="Manage local snapshots and approved cloud metadata."
      >
        <ImportLink />
      </PageHeader>
      <div className="bar">
        <SearchInput
          aria-label="Search repositories"
          placeholder="Find a repository…"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <Select
          aria-label="Repository type"
          value={type}
          onChange={(e) => filter(e.target.value)}
        >
          {["All types", "Local", "Cloud"].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </Select>
        <Select
          aria-label="Sort repositories"
          value={sort}
          onChange={(e) => order(e.target.value)}
        >
          {["Name A–Z", "Name Z–A", "Most files", "Recently opened"].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </Select>
        <div className="seg">
          <button aria-label="List view" aria-pressed={!grid} onClick={() => layout(false)}>
            <List size={17} />
          </button>
          <button aria-label="Grid view" aria-pressed={grid} onClick={() => layout(true)}>
            <LayoutGrid size={17} />
          </button>
        </div>
      </div>
      <div className="bar my-4">
        <p role="status">
          {results.length} of {catalog.entries.length}{" "}
          {catalog.entries.length === 1 ? "repository" : "repositories"}
        </p>
        {(results.length > 0 || !catalog.entries.length) && (q || type !== "All types") && (
          <button
            className="jump"
            onClick={() => {
              filter("All types");
              search("");
            }}
          >
            Clear filters
          </button>
        )}
      </div>
      {catalog.error && <p role="alert">{catalog.error}</p>}
      <div className={grid ? "repo-grid" : ""}>
        {results.map((r) => (
          <SavedCard key={r.kind + r.id} item={r} catalog={catalog} />
        ))}
      </div>
      {!catalog.loaded ? (
        <p role="status">Loading repositories…</p>
      ) : !catalog.entries.length ? (
        catalog.error ? (
          <button className="pill" onClick={catalog.refresh}>
            Retry
          </button>
        ) : (
          <Start />
        )
      ) : (
        !results.length && (
          <div className="box stack">
            <h2>No matching repositories</h2>
            <p>Try a different name or repository type.</p>
            <Button
              onClick={() => {
                filter("All types");
                search("");
              }}
            >
              Clear filters
            </Button>
          </div>
        )
      )}
    </div>
  );
}
