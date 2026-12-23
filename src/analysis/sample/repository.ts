import { components, edges as landing } from "./projection";
import { paperTrade } from "@/config/sample";

// Public fixture keys are scoped by revision. Only these reviewed keys can appear in links.
export type Revision = "A" | "B";
export interface SourceFile {
  id: string;
  path: string;
  code: string;
  language: string;
  test: boolean;
}
export interface Entity {
  id: string;
  file: string;
  name: string;
  kind: "Function" | "Test" | "Component" | "Route" | "Model" | "Constant" | "File" | "Class";
  line: number;
  end: number;
}
export interface Relation {
  from: string;
  to: string;
  line: number;
  type: "IMPORTS" | "CALLS" | "HANDLED_BY" | "REQUESTS" | "READS_FROM";
  reason: string;
  inferred: boolean;
}
export interface Snapshot {
  revision: Revision;
  files: SourceFile[];
  symbols: Entity[];
  nodes: Entity[];
  links: Relation[];
  diagnostics: { file: string; line: number; reason: string }[];
}
export interface Repository {
  id: string;
  name: string;
  branch: string;
  description: string;
  snapshots: Record<Revision, Snapshot>;
}
export const seed = "value";
function snapshot(revision: Revision): Snapshot {
  const head = revision === "B";
  const files: SourceFile[] = [];
  function add(id: string, path: string, code: string) {
    files.push({
      id,
      path,
      code,
      language: path.endsWith("tsx") ? "TSX" : "TypeScript",
      test: path.startsWith("tests/"),
    });
  }
  for (const [key, entry] of Object.entries(components)) {
    let source: string = entry.code;
    if (head && key === "value")
      source = source
        .replace("return p.units * p.price;", "return roundCents(p.units * p.price);")
        .replace(
          "export function legacyFee() { return 1; }",
          "\n\nexport function roundCents(value: number) { return Math.round(value * 100) / 100; }",
        );
    if (head && key === "summary")
      source = source.replace(", legacyFee", "").replace(" - legacyFee()", "");
    add("f-" + key, entry.path, source);
  }
  for (const [side, other] of [
    ["left", "right"],
    ["right", "left"],
  ]) {
    add(
      "f-" + side,
      "src/watch/" + side + ".ts",
      `import { ${other} } from "./${other}";

export function ${side}(): void {
  ${other}();
}`,
    );
  }
  add(
    "f-dispatch",
    "src/plugins/quote.ts",
    `import { quote } from "./missing";

export function dispatch(registry, key) {
  const price = quote();
  return registry[key](price);
}`,
  );
  add(
    "f-labelTest",
    "tests/label.test.ts",
    `import { describePosition } from "../src/domain/portfolio";

function checkLabel() {
  expect(describePosition({units: 2, price: 1})).toBe("2");
}

test("label", checkLabel);`,
  );
  if (!head)
    add(
      "f-feeTest",
      "tests/fee.test.ts",
      `import { legacyFee } from "../src/domain/portfolio";

function checkFee() {
  expect(legacyFee()).toBe(1);
}

test("fee", checkFee);`,
    );
  files.sort((a, b) => a.path.localeCompare(b.path));
  const symbols: Entity[] = [];
  function declare(
    id: string,
    name: string,
    line: number,
    end = line,
    kind: Entity["kind"] = "Function",
    owner = id,
  ) {
    symbols.push({ id, name, line, end, kind, file: "f-" + owner });
  }
  declare("value", "calculatePortfolioValue", 2, 5);
  declare("label", "describePosition", 7, 7, "Function", "value");
  declare("unused", "unusedLabel", 9, 9, "Constant", "value");
  if (head) declare("round", "roundCents", 13, 13, "Function", "value");
  else declare("fee", "legacyFee", 11, 11, "Function", "value");
  declare("model", "loadPosition", 3, 5);
  declare("position", "Position", 1, 1, "Model", "model");
  declare("summary", "getSummary", 5, 9);
  declare("auth", "requireUser", 1, 4);
  declare("controller", "portfolioController", 4, 7);
  declare("route", "GET /portfolio", 4, 4, "Route");
  declare("ui", "PortfolioCard", 2, 6, "Component");
  declare("left", "left", 3, 5);
  declare("right", "right", 3, 5);
  declare("dispatch", "dispatch", 3, 6);
  for (const f of files.filter((f) => f.test)) {
    const name = f.code.split("\n")[2]?.match(/function (\w+)/)?.[1];
    if (!name) throw new Error("Missing sample callback");
    declare(f.id.slice(2), name, 3, 5, "Test");
  }
  const nodes = files
    .map<Entity>((f) => ({
      id: f.id,
      file: f.id,
      name: f.path.split("/").at(-1)!,
      kind: "File",
      line: 1,
      end: f.code.split("\n").length,
    }))
    .concat(symbols);
  const links: Relation[] = landing.map((e) => ({
    ...e,
    inferred: !!e.inferred,
    type: e.from === "route" ? "HANDLED_BY" : e.inferred ? "REQUESTS" : "CALLS",
  }));
  function edge(from: string, to: string, line: number, type: Relation["type"] = "CALLS") {
    const inferred = type === "READS_FROM";
    const name = nodes.find((n) => n.id === to)!.name;
    links.push({
      from,
      to,
      line,
      type,
      inferred,
      reason: inferred
        ? "ORM name suggests Position. The schema is unavailable."
        : (type === "IMPORTS" ? "Imports " : "Calls ") + name,
    });
  }
  edge("model", "position", 4, "READS_FROM");
  edge("left", "right", 4);
  edge("right", "left", 4);
  edge("labelTest", "label", 4);
  if (head) edge("value", "round", 4);
  else {
    edge("summary", "fee", 8);
    edge("feeTest", "fee", 4);
  }
  for (const [from, to, line] of [
    ["summary", "model", 1],
    ["summary", "value", 2],
    ["controller", "auth", 1],
    ["controller", "summary", 2],
    ["route", "controller", 1],
    ["left", "right", 1],
    ["right", "left", 1],
    ["valueTest", "value", 1],
    ["summaryTest", "summary", 1],
    ["labelTest", "value", 1],
    ["loginTest", "auth", 1],
    ["feeTest", "value", 1],
  ] as const) {
    if (!head || from !== "feeTest") edge("f-" + from, "f-" + to, line, "IMPORTS");
  }
  return {
    revision,
    files,
    nodes,
    symbols,
    links,
    diagnostics: [
      { file: "f-dispatch", line: 1, reason: "Missing module ./missing" },
      { file: "f-dispatch", line: 4, reason: "quote has no resolved binding" },
      { file: "f-dispatch", line: 5, reason: "Computed registry key" },
    ],
  };
}
export const repository: Repository = {
  ...paperTrade,
  description:
    "A TypeScript trading sample with a React portfolio card, Express handler and valuation service.",
  snapshots: { A: snapshot("A"), B: snapshot("B") },
};
export const { A, B } = repository.snapshots;
export function entity(s: Snapshot, id: string) {
  return s.nodes.find((n) => n.id === id)!;
}
export function fileOf(s: Snapshot, id: string) {
  return s.files.find((f) => f.id === entity(s, id).file)!;
}
export function excerpt(s: Snapshot, id: string) {
  const n = entity(s, id);
  return fileOf(s, id)
    .code.split("\n")
    .slice(n.line - 1, n.end)
    .join("\n");
}
export const isFunction = (n: Entity) => ["Function", "Test", "Component"].includes(n.kind);
export const imports = (s: Snapshot) => s.links.filter((e) => e.type === "IMPORTS");
