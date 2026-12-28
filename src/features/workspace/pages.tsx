"use client";
import { useState, useContext } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FolderGit2,
  Ellipsis,
  Network,
  CodeXml,
  GitCompare,
  BookOpen,
  Terminal,
  Clock3,
  LayoutGrid,
  List,
} from "lucide-react";
import { Badge } from "@/components/ui/display";
import { Button } from "@/components/ui/button";
import { Dropdown } from "@/components/ui/interactive";
import { SearchInput, Select } from "@/components/ui/fields";
import { BranchBadge } from "@/components/ui/developer";

import { A, repository } from "@/analysis/sample/repository";
import { demoHref, globalPages } from "./routes";
import { Inspect } from "./inspect";
import { Recent, useCatalog, SavedCard, SaveActions } from "./catalog";
import { useOptions } from "./options";
import { Session } from "./session";
import { PageHeader, ResourceRow, DemoLink, ImportLink, SampleArt } from "./common";
export { ImportPage } from "./importer";

const languages = Array.from(new Set(A.files.map((f) => f.language))).join(" · ");
const stats = [
  "1 demo repository",
  Object.keys(repository.snapshots).length + " snapshots",
  A.files.length + " files in A",
  languages,
];
function Actions() {
  const router = useRouter();
  return (
    <Dropdown
      trigger={
        <Button aria-label="PaperTrade actions" iconOnly variant="outline">
          <Ellipsis size={16} />
        </Button>
      }
      items={[
        { label: "Open overview", action: () => router.push(demoHref()) },
        { label: "Explore architecture", action: () => router.push(demoHref("architecture")) },
        {
          label: "Compare snapshots",
          action: () => router.push(demoHref("impact") + "?compare=1"),
        },
      ]}
    />
  );
}
export function Dashboard() {
  const prefs = useOptions();
  const catalog = useCatalog();
  const { visits } = useContext(Session);
  if (catalog.opened)
    return (
      <Inspect
        key={JSON.stringify([
          catalog.opened.meta.repo,
          catalog.opened.meta.snapshot,
          catalog.opened.mapLink,
          catalog.opened.sourceLink,
        ])}
        returnLabel="dashboard"
        mapLink={catalog.opened.mapLink}
        sourceLink={catalog.opened.sourceLink}
        auto={catalog.opened.analyzeOnOpen}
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
        description="Browse your workspace and trace a change through PaperTrade."
      >
        <div className="bar">
          <ImportLink />
          <DemoLink />
        </div>
      </PageHeader>
      <div className="bar spread mb-3">
        <h2>Recent repositories</h2>
        <Link className="jump" href={globalPages.repositories.href}>
          Manage repositories →
        </Link>
      </div>
      <section className="ws-sample">
        <div>
          <div className="ws-eyebrow">
            <FolderGit2 size={15} />
            Bundled demo · Ready
          </div>
          <h2>
            <Link href={demoHref()}>PaperTrade</Link>
            <BranchBadge name={repository.branch} />
            <Actions />
          </h2>
          <p>{repository.description}</p>
          {visits[0] && <p>Last opened at {visits[0].time}</p>}
          <Link className="button" data-variant="outline" href={demoHref("architecture")}>
            <Network size={16} />
            Explore architecture
          </Link>
        </div>
        <SampleArt />
      </section>
      <div className="bar facts">
        {stats.map((x) => (
          <span key={x}>{x}</span>
        ))}
      </div>
      <Recent catalog={catalog} />
      <div className="ws-columns">
        <section>
          <h2>Quick actions</h2>
          <ResourceRow label="Open Code Explorer" icon={CodeXml} href={demoHref("code")} />
          <ResourceRow
            label="Compare sample snapshots"
            icon={GitCompare}
            href={demoHref("impact") + "?compare=1"}
          />
          <ResourceRow label="Interactive demo" icon={BookOpen} href="/#demo" />
          <ResourceRow label="Worker sandbox" icon={Terminal} href="/sandbox" />
        </section>
        <section>
          <h2>Recent activity · this session</h2>
          {visits.length ? (
            visits.map((v, i) => (
              <ResourceRow
                key={i}
                icon={Clock3}
                label={v.title + " · " + v.time}
                href={v.href}
              />
            ))
          ) : (
            <p className="py-4">Open a sample tool to see your recent visits here.</p>
          )}
          <p className="ws-note">
            {prefs.dense ? "Compact" : "Standard"} spacing · {prefs.layout} graph · {prefs.size}
            px editor.{" "}
            <Link className="jump" href={globalPages.import.href}>
              Review import options
            </Link>{" "}
            or explore the sample.
          </p>
        </section>
      </div>
    </div>
  );
}
export function Repositories() {
  const [q, search] = useState(""),
    [type, filter] = useState("All types"),
    [sort, order] = useState("Name A–Z"),
    [grid, layout] = useState(false);
  const { visits } = useContext(Session);
  const catalog = useCatalog();
  const results = catalog.entries
    .filter(
      (r) =>
        (type === "All types" ||
          (type === "Personal"
            ? r.kind !== "Demo"
            : type ===
              (r.kind === "Imported" ? "Local" : r.kind === "Public" ? "Cloud" : r.kind))) &&
        [
          r.name,
          r.kind,
          ...(r.kind === "Imported"
            ? [r.record.history[0]?.primary, ...r.record.history[0]!.stack]
            : r.kind === "Public"
              ? [r.record.githubUrl]
              : [repository.description, languages]),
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
          catalog.opened.mapLink,
          catalog.opened.sourceLink,
        ])}
        mapLink={catalog.opened.mapLink}
        sourceLink={catalog.opened.sourceLink}
        auto={catalog.opened.analyzeOnOpen}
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
        description="Manage saved copies and explore the bundled example."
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
          {["All types", "Demo", "Personal", "Local", "Cloud"].map((x) => (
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
        {results.length > 0 && (q || type !== "All types") && (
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
        {results.map((r) =>
          r.kind !== "Demo" ? (
            <SavedCard key={r.kind + r.id} item={r} catalog={catalog} />
          ) : (
            <article className="box" key={r.id}>
              <div className="bar spread">
                <h2 className="bar">
                  <FolderGit2 className="text-primary" size={19} />
                  <Link href={demoHref()}>{r.name}</Link>
                  <Badge tone="success">Demo · Ready</Badge>
                </h2>
                <Actions />
              </div>
              <p className="py-3">{repository.description}</p>
              <div className="bar spread">
                <div className="bar">
                  <BranchBadge name={repository.branch} />
                  {languages} · {A.files.length} files
                </div>
                <Link className="jump" href={demoHref()}>
                  Open repository →
                </Link>
              </div>
              <SaveActions catalog={catalog} />
              <details>
                <summary>Repository details</summary>
                <p>
                  Snapshots {Object.keys(repository.snapshots).join(", ")} ·{" "}
                  {visits.length ? "Last opened " + visits[0]?.time : "Unopened this session"} ·
                  Hand-authored relationships
                </p>
              </details>
            </article>
          ),
        )}
      </div>
      {!results.length && (
        <div className="box stack">
          <h2>{type === "Personal" ? "No personal imports" : "No matching repositories"}</h2>
          <p>Clear filters to explore the bundled example.</p>
          <Button
            onClick={() => {
              filter("All types");
              search("");
            }}
          >
            Clear filters
          </Button>
        </div>
      )}
    </div>
  );
}
