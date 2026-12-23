// A hand-authored projection of PaperTrade A. None of these snippets run.
export const components = {
  ui: {
    name: "PortfolioCard.tsx",
    kind: "React component",
    path: "src/ui/PortfolioCard.tsx",
    code: `
export function PortfolioCard() {
  const load = () =>
    fetch("/portfolio");
  return <button onClick={load}>Refresh</button>;
}`,
  },
  route: {
    name: "GET /portfolio",
    kind: "API endpoint",
    path: "src/api/routes.ts",
    code: `import { portfolioController } from "./controller";


app.get("/portfolio", portfolioController);`,
  },
  controller: {
    name: "controller.ts",
    kind: "Controller",
    path: "src/api/controller.ts",
    code: `import { requireUser } from "../auth/login";
import { getSummary } from "../services/summary";

export async function portfolioController(req, res) {
  const id = requireUser(req.session);
  res.json(await getSummary(id));
}`,
  },
  auth: {
    name: "login.ts",
    kind: "Auth module",
    path: "src/auth/login.ts",
    code: `export function requireUser(session) {
  if (!session) throw new Error("Sign in");
  return session.userId;
}`,
  },
  loginTest: {
    name: "login.test.ts",
    kind: "Test file",
    path: "tests/login.test.ts",
    code: `import { requireUser } from "../src/auth/login";

function checkLogin() {
  expect(requireUser({userId: 7})).toBe(7);
}

test("session", checkLogin);`,
  },
  summary: {
    name: "summary.ts",
    kind: "Service",
    path: "src/services/summary.ts",
    code: `import { loadPosition } from "../data/position";
import { calculatePortfolioValue as valueOf, legacyFee } from "../domain/portfolio";


export async function getSummary(id) {
  const position = await loadPosition(id);
  const value = valueOf(position);
  return value - legacyFee();
}`,
  },
  model: {
    name: "position.ts",
    kind: "Data model",
    path: "src/data/position.ts",
    code: `export type Position = { units: number; price: number };

export function loadPosition(userId) {
  return prisma.position.findFirst({ where: { userId } });
}`,
  },
  value: {
    name: "calculatePortfolioValue()",
    kind: "Function",
    path: "src/domain/portfolio.ts",
    code: `type Position = { units: number; price: number };
export function calculatePortfolioValue(p: Position | null) {
  if (!p) return 0;
  return p.units * p.price;
}

export function describePosition(p: Position) { return String(p.units); }

export const unusedLabel = "USD";

export function legacyFee() { return 1; }`,
  },
  summaryTest: {
    name: "summary.test.ts",
    kind: "Test file",
    path: "tests/summary.test.ts",
    code: `import { getSummary } from "../src/services/summary";

async function checkSummary() {
  expect(await getSummary(7)).toBeCloseTo(0.234);
}

test("summary", checkSummary);`,
  },
  valueTest: {
    name: "portfolio.test.ts",
    kind: "Test file",
    path: "tests/portfolio.test.ts",
    code: `import { calculatePortfolioValue as total } from "../src/domain/portfolio";

function checkValue() {
  expect(total({units: 1, price: 1.234})).toBe(1.234);
}

test("fractional value", checkValue);`,
  },
} as const;
export type Id = keyof typeof components;
export const ids = Object.keys(components) as Id[];
export type LinkEvidence = {
  from: Id;
  to: Id;
  line: number;
  reason: string;
  inferred?: boolean;
};
export const edges: LinkEvidence[] = [
  {
    from: "ui",
    to: "route",
    line: 4,
    reason: "Its fetch path matches the route. The API base may differ.",
    inferred: true,
  },
  {
    from: "route",
    to: "controller",
    line: 4,
    reason: "Registers portfolioController as its handler.",
  },
  {
    from: "controller",
    to: "summary",
    line: 6,
    reason: "The handler returns the result of getSummary.",
  },
  {
    from: "controller",
    to: "auth",
    line: 5,
    reason: "The handler checks the session with requireUser.",
  },
  { from: "loginTest", to: "auth", line: 4, reason: "Calls requireUser directly." },
  {
    from: "summary",
    to: "model",
    line: 6,
    reason: "Loads the position before calculating its value.",
  },
  {
    from: "summary",
    to: "value",
    line: 7,
    reason: "Calls the calculation through its valueOf alias.",
  },
  {
    from: "summaryTest",
    to: "summary",
    line: 4,
    reason: "Exercises getSummary and checks the returned total.",
  },
  {
    from: "valueTest",
    to: "value",
    line: 4,
    reason: "Calls the calculation directly with a fractional price.",
  },
];
export function filename(id: Id) {
  return components[id].path.split("/").at(-1)!;
}
