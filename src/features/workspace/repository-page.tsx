import Link from "next/link";
import { ArrowRight, FolderGit2 } from "lucide-react";
import { components, type Id } from "@/components/landing/sample";
import { paperTrade } from "@/config/sample";
import { Badge } from "@/components/ui/display";
import { BranchBadge, CodeBlock } from "@/components/ui/developer";
import { demoHref, findView, root, type View, type ViewId } from "./routes";
import { PageHeader, ResourceRow } from "./pages";

type Preview = {
  title: string;
  note: string;
  excerpt?: [Id, number];
  action?: [string, string];
};
const previews: Record<Exclude<ViewId, "overview">, Preview> = {
  architecture: {
    title: "Follow the portfolio request",
    note: "The full canvas is planned. Explore the connected sample nodes in the interactive demo.",
    action: ["Explore sample graph", "/#demo"],
  },
  code: {
    title: "A calculation in portfolio.ts",
    note: "This is a read-only sample. File navigation and definition lookup are planned.",
    excerpt: ["value", 4],
  },
  dependencies: {
    title: "An imported function alias",
    note: "The summary service calls calculatePortfolioValue as valueOf. A searchable dependency explorer is planned.",
    excerpt: ["summary", 7],
  },
  assistant: {
    title: "Explore sample questions",
    note: "Live answers are unavailable. The public demo has prewritten answers with source references.",
    action: ["View sample conversation", "/#assistant"],
  },
  impact: {
    title: "What if the result is rounded?",
    note: "Change comparisons are planned. Try the rounding example to see how a change can reach a caller.",
    action: ["Try the simulation", "/#impact"],
  },
  tests: {
    title: "A fractional price example",
    note: "This test checks the original calculation. Test recommendations are planned. No tests have been run here.",
    excerpt: ["valueTest", 4],
  },
  quality: {
    title: "A guard for missing positions",
    note: "The guard returns zero when the position is missing. Automated quality checks are planned.",
    excerpt: ["value", 3],
  },
  api: {
    title: components.route.name,
    note: "The sample registers a handler for the portfolio route. Automatic endpoint discovery is planned.",
    excerpt: ["route", 4],
  },
  documentation: {
    title: "No documentation generated",
    note: "Source-linked documentation is planned. Open the sample code preview to inspect the calculation.",
    action: ["Open Code Explorer", demoHref("code")],
  },
  reports: {
    title: "No reports yet",
    note: "Report generation and export are planned. Explore the sample impact scenario to see what an evidence path looks like.",
    action: ["Open Impact Analysis", demoHref("impact")],
  },
};
export function RepositoryPage({ view }: { view: View }) {
  const preview = view.id !== "overview" ? previews[view.id] : null;
  const source = preview?.excerpt && components[preview.excerpt[0]];
  return (
    <div className="ws-page">
      <PageHeader page={view} description={view.description}>
        <Badge tone="success">Demo repository</Badge>
      </PageHeader>
      {preview ? (
        <section className="ws-section">
          <h2>{preview.title}</h2>
          <p>{preview.note}</p>
          {source && (
            <CodeBlock
              code={source.code}
              file={source.path}
              highlightLine={preview.excerpt?.[1]}
            />
          )}
          {preview.action && (
            <Link className="ws-secondary-link" href={preview.action[1]}>
              {preview.action[0]}
              <ArrowRight size={15} />
            </Link>
          )}
          <ResourceRow label="Back to overview" href={demoHref()} icon={FolderGit2} />
        </section>
      ) : (
        <>
          <section className="ws-section">
            <h2>
              <FolderGit2 size={20} />
              {paperTrade.name}
              <BranchBadge name={paperTrade.branch} />
            </h2>
            <p>
              This TypeScript example connects a portfolio calculation to a service, an API and
              tests. These previews use hand-authored source excerpts.
            </p>
          </section>
          <div className="ws-columns">
            {(
              [
                ["Explore the sample", ["architecture", "code", "dependencies"]],
                ["Review a change", ["impact", "tests", "quality"]],
              ] as const
            ).map(([title, ids]) => (
              <section key={title}>
                <h2>{title}</h2>
                {ids.map((id) => {
                  const tool = findView(id)!;
                  return (
                    <ResourceRow
                      key={id}
                      label={tool.label}
                      icon={tool.icon}
                      href={demoHref(id)}
                    />
                  );
                })}
              </section>
            ))}
          </div>
          <Link className="ws-secondary-link" href={root}>
            Return to dashboard <ArrowRight size={15} />
          </Link>
        </>
      )}
    </div>
  );
}
