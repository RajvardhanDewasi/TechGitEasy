"use client";
import { Suspense, type ComponentType } from "react";
import { useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import Link from "next/link";
import { A, B, seed, entity } from "@/analysis/sample/repository";
import { globalPages, demoHref, findView, type ViewId } from "./routes";
import { PageHeader } from "./common";
import { Overview } from "./overview";
import { WorkspaceState } from "./states";
import type { ToolProps } from "./tools";
const pages: Record<ViewId, ComponentType<ToolProps>> = {
  quality: dynamic(() => import("./quality")),
  api: dynamic(() => import("./api")),
  documentation: dynamic(() => import("./publications").then((m) => m.Documentation)),
  reports: dynamic(() => import("./publications").then((m) => m.Reports)),
  overview: Overview,
  assistant: dynamic(() => import("./assistant")),
  impact: dynamic(() => import("./impact")),
  tests: dynamic(() => import("./tests")),
  architecture: dynamic(() => import("./architecture")),
  code: dynamic(() => import("./code")),
  dependencies: dynamic(() => import("./dependencies")),
};
function Body({ view }: { view: ViewId }) {
  const q = useSearchParams(),
    s = q.get("v") === "B" ? B : A;
  const id = q.get("id") ?? seed,
    n = entity(s, id);
  const line = Number(q.get("line") ?? n?.line);
  if (!n || !Number.isInteger(line) || line < 1 || line > entity(s, n.file).end)
    return (
      <div className="ws-empty">
        <h2>Source location unavailable</h2>
        <Link className="jump" href={demoHref(view)}>
          Open the default sample
        </Link>
      </div>
    );
  const Tool = pages[view];
  return (
    <Tool
      key={
        view === "code" || view === "architecture" || view === "impact"
          ? view
          : view + s.revision + id + q.toString()
      }
      s={s}
      id={id}
      line={line}
      compare={q.get("compare") === "1"}
    />
  );
}
function Heading({ view }: { view: ViewId }) {
  const params = useSearchParams();
  const back =
    view === "overview"
      ? { href: globalPages.repositories.href, label: "repositories" }
      : { href: demoHref() + (params.get("v") === "B" ? "?v=B" : ""), label: "overview" };
  return (
    <PageHeader page={findView(view)!} back={back} description="PaperTrade · Demo repository" />
  );
}
export function RepositoryPage({ view }: { view: ViewId }) {
  const full = view === "architecture" || view === "code";
  return (
    <div className={full ? "lab studio" : "ws-page lab"}>
      <Suspense>
        <Heading view={view} />
      </Suspense>
      <Suspense fallback={<WorkspaceState status="loading" />}>
        <Body view={view} />
      </Suspense>
    </div>
  );
}
