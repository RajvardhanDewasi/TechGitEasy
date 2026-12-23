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
import { Session } from "./session";
import { PageHeader, ResourceRow, DemoLink, ImportLink, SampleArt } from "./common";
export { ImportPage } from "./importer";
const catalog = [repository];
const languages = Array.from(new Set(A.files.map((f) => f.language))).join(" · ");
const stats = [
  catalog.length + " demo repository",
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
  const { visits } = useContext(Session);
  return (
    <div className="ws-page lab">
      <PageHeader
        page={globalPages.dashboard}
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
            No personal imports.{" "}
            <Link className="jump" href={globalPages.import.href}>
              Review import options
            </Link>{" "}
            or try the sample without signing in.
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
  const results = catalog
    .filter(
      (r) =>
        type !== "Personal" &&
        [r.name, r.description, languages]
          .join(" ")
          .toLowerCase()
          .includes(q.trim().toLowerCase()),
    )
    .sort((a, b) =>
      sort === "Most files"
        ? b.snapshots.A.files.length - a.snapshots.A.files.length
        : a.name.localeCompare(b.name) * (sort === "Name A–Z" ? 1 : -1),
    );
  return (
    <div className="ws-page lab">
      <PageHeader
        page={globalPages.repositories}
        description="One bundled project is available in Guest Mode."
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
          {["All types", "Demo", "Personal"].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </Select>
        <Select
          aria-label="Sort repositories"
          value={sort}
          onChange={(e) => order(e.target.value)}
        >
          {["Name A–Z", "Name Z–A", "Most files"].map((x) => (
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
      <p className="my-4" role="status">
        {results.length} of {catalog.length} repositories
      </p>
      <div className={grid ? "repo-grid" : ""}>
        {results.map((r) => (
          <article className="box" key={r.id}>
            <div className="bar spread">
              <h2 className="bar">
                <FolderGit2 className="text-primary" size={19} />
                <Link href={demoHref()}>{r.name}</Link>
                <Badge tone="success">Demo · Ready</Badge>
              </h2>
              <Actions />
            </div>
            <p className="py-3">{r.description}</p>
            <div className="bar spread">
              <div className="bar">
                <BranchBadge name={r.branch} />
                {languages} · {A.files.length} files
              </div>
              <Link className="jump" href={demoHref()}>
                Open repository →
              </Link>
            </div>
            <details>
              <summary>Repository details</summary>
              <p>
                Snapshots {Object.keys(r.snapshots).join(", ")} ·{" "}
                {visits.length ? "Last opened " + visits[0]?.time : "Unopened this session"} ·
                Hand-authored relationships
              </p>
            </details>
          </article>
        ))}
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
