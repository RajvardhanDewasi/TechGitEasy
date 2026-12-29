import { type Snapshot, entity, fileOf, repository, imports } from "./repository";
import { site, cycles } from "./paths";
import { quality } from "./quality";
import { impactText, checklist, changeIds, comparisonText } from "./change";
export const documents = [
  "Repository README",
  "Architecture overview",
  "API documentation",
  "Function documentation",
  "Developer onboarding guide",
  "Dependency report",
];
export const reports = [
  "Repository overview",
  "Dependencies",
  "Change impact",
  "Test recommendations",
  "Code quality",
];
export function generate(title: string, s: Snapshot, id: string, compare = false) {
  const routes = s.symbols.filter((n) => n.kind === "Route");
  const source = (x: string) => fileOf(s, x).path + ":" + entity(s, x).line;
  const relations = s.links.map(
    (e) =>
      "- " +
      entity(s, e.from).name +
      " " +
      e.type +
      " " +
      entity(s, e.to).name +
      " · " +
      site(s, e) +
      " · " +
      (e.inferred ? "Inferred" : "Resolved"),
  );
  const overview = [
    repository.description,
    s.files.length +
      " source and test files · " +
      imports(s).length +
      " internal imports · " +
      cycles(s).length +
      " import cycle(s)",
    "## Entry points",
    ...routes.map((r) => r.name + " · " + source(r.id)),
    "PortfolioCard · " + source("ui"),
  ];
  let sections: string[];
  switch (title) {
    case "Architecture overview":
      sections = [
        ...overview,
        "## Semantic links",
        ...relations.filter((l) => !l.includes(" IMPORTS ")),
      ];
      break;
    case "API documentation":
      sections = [
        "## GET /portfolio",
        "Session required. No request body. Returns the numeric summary. The model link is inferred.",
        ...relations.filter((l) =>
          /HANDLED_BY|REQUESTS|READS_FROM|portfolioController CALLS|summary.ts:6/.test(l),
        ),
      ];
      break;
    case "Function documentation":
      sections = s.symbols.flatMap((n) => [
        "## " + n.name,
        n.kind + " · " + source(n.id) + "–" + n.end,
        ...relations.filter((l) => l.startsWith("- " + n.name + " ")),
      ]);
      break;
    case "Developer onboarding guide":
      sections = [
        ...overview,
        "## Follow a change",
        "Open " +
          source("value") +
          " and inspect the guard. Follow valueOf at " +
          fileOf(s, "summary").path +
          ":7. Review the direct test in " +
          source("valueTest") +
          ". Run trusted tests separately.",
      ];
      break;
    case "Dependencies":
    case "Dependency report":
      sections = ["## Consumer → dependency", ...relations];
      break;
    case "Change impact":
      sections = [compare ? comparisonText() : impactText(s, id)];
      break;
    case "Test recommendations":
      sections = [
        checklist(s, compare ? changeIds(s) : [id]),
        compare && s.revision === "A"
          ? "Historical only. Exclude deleted files from head runs."
          : "Run the full suite.",
      ];
      break;
    case "Code quality":
      sections = [
        "## Review candidates",
        "Fixture rules · 1 + if guards, 50 function lines, 300 file lines, 40-token duplicate windows. Unused export hand-labeled.",
        ...quality(s).findings.map(
          (f) =>
            "- " +
            f.category +
            " · " +
            fileOf(s, f.id).path +
            ":" +
            f.line +
            " · " +
            f.why +
            " " +
            f.fix,
        ),
      ];
      break;
    default:
      sections = [...overview, "## Files", ...s.files.map((f) => "- " + f.path)];
  }
  const revision = compare && title === "Change impact" ? "A → B" : s.revision;
  const limits =
    "Hand-authored sample only. No live analysis, test execution or runtime coverage. Inferences need verification. No skipped fixture files.";
  const lines = [
    "# " + title,
    "PaperTrade · Demo · Snapshot " + revision,
    ...sections,
    "## Limitations",
    limits,
    ...s.diagnostics.map(
      (d) => "- " + fileOf(s, d.file).path + ":" + d.line + " · " + d.reason,
    ),
  ];
  return {
    repository: repository.id,
    title,
    revision,
    limits,
    sections,
    markdown: lines.join("\n\n"),
  };
}
