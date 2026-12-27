import ts from "typescript";
import { clip } from "./declarations";
import { literal, type link } from "./references";
import type { Declaration, Route } from "./model";
const http = /^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)$/;
const verbs = new Map(
  Object.entries({
    findMany: "Read",
    findUnique: "Read",
    findFirst: "Read",
    findUniqueOrThrow: "Read",
    findFirstOrThrow: "Read",
    create: "Create",
    createMany: "Create",
    update: "Update",
    updateMany: "Update",
    delete: "Delete",
    deleteMany: "Delete",
    aggregate: "Aggregate",
    groupBy: "Aggregate",
    count: "Count",
    upsert: "Upsert",
  }),
);
function role(d: Declaration | undefined, label: string, why: string) {
  if (d && !d.roles.includes(label)) {
    d.roles.push(label);
    d.evidence.push(why);
  }
}
function jsx(e: ts.Expression): boolean {
  if (ts.isJsxElement(e) || ts.isJsxSelfClosingElement(e) || ts.isJsxFragment(e)) return true;
  if (ts.isParenthesizedExpression(e)) return jsx(e.expression);
  if (ts.isConditionalExpression(e)) return jsx(e.whenTrue) || jsx(e.whenFalse);
  return (
    ts.isBinaryExpression(e) &&
    e.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken &&
    jsx(e.right)
  );
}
export function detect(ctx: ReturnType<typeof link>) {
  const { out, origin, lookup, byNode, byId, at, work } = ctx;
  const routers = new Map<string, string>(),
    mounts = new Map<string, { parent: string; prefix?: string }[]>();
  function route(row: Omit<Route, "id">) {
    const id = JSON.stringify([row.at.file, row.at.start, row.method, row.path]);
    out.routes.push({ ...row, id });
    role(byId.get(row.target ?? ""), "API handler", row.evidence);
  }
  for (const { node: n, owner } of work) {
    const s = byNode.get(n);
    if (s && ts.isClassLike(n))
      for (const h of n.heritageClauses ?? [])
        for (const t of h.types) {
          const info = origin(t.expression);
          if (info?.source === "react" && ["Component", "PureComponent"].includes(info.name))
            role(s, "React component", "React base class");
        }
    const returned = ts.isReturnStatement(n)
      ? n.expression
      : ts.isArrowFunction(n) && !ts.isBlock(n.body)
        ? n.body
        : undefined;
    const fn = ts.isArrowFunction(n) ? s : owner;
    if (
      fn &&
      returned &&
      jsx(returned) &&
      (/^[A-Z]/.test(fn.name) || fn.default) &&
      ["Function", "Arrow"].includes(fn.kind)
    )
      role(fn, "React component", "Inferred from JSX return");
    if (!ts.isCallExpression(n)) continue;
    const expr = n.expression,
      info = origin(expr),
      first = n.arguments[0];
    const bound = ts.isVariableDeclaration(n.parent) ? byNode.get(n.parent) : undefined;
    if (info?.source === "react") {
      if (["memo", "forwardRef"].includes(info.name) && first)
        role(
          bound ?? byNode.get(first) ?? lookup(first),
          "React component",
          "React." + info.name + " wrapper",
        );
      if (
        /^use(State|Effect|Memo|Callback|Context|Ref|Reducer|LayoutEffect|Id|Transition)$/.test(
          info.name,
        )
      ) {
        out.refs.push({
          at: at(expr),
          kind: "React hook",
          owner: owner?.id,
          status: "external",
          text: clip(expr),
          evidence: "React." + info.name,
        });
        if (owner && /^use[A-Z]/.test(owner.name))
          role(owner, "Hook", "Calls React." + info.name);
      }
    }
    if (bound && info?.source === "express" && ["Router", "default", "*"].includes(info.name))
      routers.set(bound.id, info.name === "Router" ? "router" : "app");
    if (
      bound &&
      ts.isCallExpression(expr) &&
      clip(expr.expression) === "require" &&
      literal(expr.arguments[0]) === "express"
    )
      routers.set(bound.id, "app");
    if (ts.isPropertyAccessExpression(expr) && ts.isPropertyAccessExpression(expr.expression)) {
      const model = expr.expression.name.text,
        operation = expr.name.text,
        action = verbs.get(operation);
      if (action && clip(expr.expression.expression) === "prisma")
        out.operations.push({
          at: at(n),
          kind: "Prisma candidate",
          text: clip(n),
          owner: owner?.id,
          model,
          operation,
          action,
          status: "unresolved",
          evidence: "Inferred from prisma delegate and operation name",
        });
    }
    const fetch = ts.isIdentifier(expr) && expr.text === "fetch" && !lookup(expr);
    if (fetch || (info?.source === "axios" && http.test(info.name.toUpperCase()))) {
      let method = fetch ? "GET" : info!.name.toUpperCase();
      if (fetch && n.arguments[1]) {
        const options = n.arguments[1];
        if (!ts.isObjectLiteralExpression(options)) method = "?";
        else
          for (const p of options.properties) {
            if (ts.isSpreadAssignment(p)) method = "?";
            if (p.name && clip(p.name).replace(/['"]/g, "") === "method")
              method = ts.isPropertyAssignment(p)
                ? (literal(p.initializer)?.toUpperCase() ?? "?")
                : "?";
          }
      }
      out.requests.push({
        at: at(n),
        kind: "Request",
        text: clip(n),
        owner: owner?.id,
        status: "unresolved",
        evidence: "Static request syntax",
        method,
        url: literal(first),
        matches: [],
      });
    }
  }
  const registrations: {
    router: string;
    method: string;
    path?: string;
    handlers: readonly ts.Expression[];
    node: ts.CallExpression;
  }[] = [];
  for (const { node: n } of work) {
    if (!ts.isCallExpression(n) || !ts.isPropertyAccessExpression(n.expression)) continue;
    const method = n.expression.name.text.toUpperCase();
    let base = n.expression.expression;
    while (
      ts.isCallExpression(base) &&
      ts.isPropertyAccessExpression(base.expression) &&
      http.test(base.expression.name.text.toUpperCase())
    )
      base = base.expression.expression;
    const chain =
      ts.isCallExpression(base) &&
      ts.isPropertyAccessExpression(base.expression) &&
      base.expression.name.text === "route"
        ? base
        : undefined;
    const router = lookup(
      chain && ts.isPropertyAccessExpression(chain.expression)
        ? chain.expression.expression
        : base,
    )?.id;
    if (!router || !routers.has(router)) continue;
    const args = n.arguments;
    if (method === "USE") {
      const child = lookup(args.at(-1))?.id;
      if (child && routers.has(child))
        mounts.set(child, [
          ...(mounts.get(child) ?? []),
          { parent: router, prefix: args.length === 1 ? "" : literal(args[0]) },
        ]);
    } else if (http.test(method))
      registrations.push({
        router,
        method,
        path: literal(chain ? chain.arguments[0] : args[0]),
        handlers: chain ? args : args.slice(1),
        node: n,
      });
  }
  function prefix(id: string, seen = new Set<string>()): string | undefined {
    if (seen.has(id) || seen.size > 32) return;
    seen.add(id);
    const parents = mounts.get(id);
    if (!parents) return routers.get(id) === "app" ? "" : undefined;
    if (parents.length !== 1 || parents[0]!.prefix === undefined) return;
    const root = prefix(parents[0]!.parent, seen);
    if (root !== undefined) return root + parents[0]!.prefix;
  }
  for (const r of registrations) {
    const root = prefix(r.router),
      handler = r.handlers.at(-1);
    const full = root !== undefined && r.path !== undefined;
    if (r.method === "GET" && r.handlers.length === 0) continue;
    route({
      framework: "Express",
      at: at(r.node),
      method: r.method,
      prefix: root,
      path: full ? (root + r.path).replace(/\/+/g, "/") : r.path,
      controller: clip(handler),
      target: lookup(handler)?.id,
      middleware: r.handlers.slice(0, -1).map(clip),
      middlewareSites: r.handlers
        .slice(0, -1)
        .map((h) => ({ at: at(h), target: (byNode.get(h) ?? lookup(h))?.id })),
      evidence: full
        ? "Inferred from Express registration and static mount"
        : "Partial Express path · dynamic or unknown mount",
    });
  }
  for (const e of out.exports) {
    const s = byId.get(e.target ?? "");
    const file = e.at.path
      .replace(/^(src\/)?/, "")
      .replace(/\.[cm]?[jt]sx?$/, "")
      .replace(/\/\([^/]+\)/g, "");
    if (
      s?.roles.includes("React component") &&
      e.local === "default" &&
      (/^app\/(.*\/)?page$/.test(file) || /^pages\/(?!api\/)/.test(file))
    )
      role(s, "Page", "Next page convention");
    if (!s || !["Function", "Arrow"].includes(s.kind)) continue;
    const app = /^app\/api\/(.*\/)?route$/.test(file) && http.test(e.local ?? "");
    const pages = /^pages\/api\//.test(file) && e.local === "default";
    if (app || pages)
      route({
        framework: app ? "Next App" : "Next Pages",
        method: app ? e.local! : "ANY",
        path: file.replace(/^(app|pages)/, "").replace(app ? /\/route$/ : /\/index$/, ""),
        at: e.at,
        controller: s.name,
        target: s.id,
        middleware: [],
        evidence: "Inferred from Next file and handler export",
      });
  }
  const keys = new Map<string, string[]>();
  for (const r of out.routes)
    if (r.path && !r.evidence.startsWith("Partial")) {
      const key = r.method + " " + r.path;
      keys.set(key, [...(keys.get(key) ?? []), r.id]);
    }
  for (const q of out.requests) {
    q.matches = keys.get(q.method + " " + q.url) ?? [];
    if (q.matches.length) q.evidence = "Inferred from equal method and path";
  }
}
