import ts from "typescript";
import { clip, type Context } from "./declarations";
import type { Binding, Declaration, Progress, Site } from "./model";
const builtin =
  /^(node:|(?:fs|path|os|events|util|crypto|stream|http|https|net|tls|zlib|child_process|buffer|assert|url|worker_threads|module|process|timers|querystring|dns|readline|vm|tty|v8|perf_hooks|string_decoder|cluster|dgram|async_hooks|constants|punycode|repl|domain|inspector)(\/|$))/;
export const literal = (n?: ts.Node) => (n && ts.isStringLiteralLike(n) ? n.text : undefined);
export function link(ctx: Context, progress: Progress) {
  const { work, at, lookup, host, out, byNode, byId } = ctx;
  const { checker } = host;
  const packages = new Map<string, { source: string; name: string }>();
  const imports = new Map<ts.Declaration, { source: string; name: string }>();
  function binding(
    n: ts.Node,
    source: ts.Expression | undefined,
    kind: string,
    local?: ts.Identifier | ts.ModuleExportName,
    imported?: string,
    typeOnly = false,
  ): Binding {
    const specifier = literal(source),
      from = n.getSourceFile().fileName;
    const target = lookup(local);
    const path = specifier
      ? host.resolve(specifier, from)?.resolvedFileName.slice(1)
      : undefined;
    const aliases = Object.keys(host.settings.get(from)?.paths ?? {});
    const status = !specifier
      ? "computed"
      : path
        ? "internal"
        : builtin.test(specifier)
          ? "builtin"
          : /^[.\\/]/.test(specifier) ||
              aliases.some(
                (k) =>
                  k === specifier ||
                  (k.includes("*") && specifier.startsWith(k.split("*")[0]!)),
              )
            ? "missing"
            : "external";
    const evidence = path
      ? "Virtual module resolution"
      : status === "missing"
        ? "No imported file matches"
        : status === "computed"
          ? "Nonliteral module"
          : "Outside imported sources";
    if (local && specifier && !path && !typeOnly) {
      const decl = checker?.getSymbolAtLocation(local)?.declarations?.[0];
      if (decl) imports.set(decl, { source: specifier, name: imported ?? "*" });
      if (target && kind === "Require")
        packages.set(target.id, { source: specifier, name: "*" });
    }
    return {
      kind,
      at: at(n),
      specifier,
      path,
      package:
        status === "external"
          ? specifier
              ?.split("/")
              .slice(0, specifier.startsWith("@") ? 2 : 1)
              .join("/")
          : undefined,
      local: local?.text,
      imported,
      typeOnly,
      target: kind === "Dynamic" || (kind === "Require" && !path) ? undefined : target?.id,
      status,
      evidence,
      text: clip(n),
    };
  }
  function publish(
    n: ts.Node,
    local: string,
    target?: Declaration,
    kind = "Export",
    typeOnly = false,
  ) {
    if (target && at(n).file === target.at.file) {
      target.exported = true;
      if (local === "default") target.default = true;
    }
    out.exports.push({
      at: at(n),
      kind,
      local,
      target: target?.id,
      typeOnly,
      status: target ? "resolved" : checker ? "unresolved" : "syntax",
      text: clip(n),
      evidence: target ? "Declaration binding" : "Unknown export",
    });
  }
  progress("Resolving imports and exports");
  for (const { node: n } of work) {
    const s = byNode.get(n);
    if (s?.exported && s.at.start === n.getStart() && s.modifiers.includes("export"))
      publish(
        n,
        s.default ? "default" : s.name,
        s,
        "Declaration",
        ["Type", "Interface"].includes(s.kind),
      );
    if (ts.isImportDeclaration(n)) {
      const c = n.importClause,
        m = n.moduleSpecifier,
        b = c?.namedBindings;
      if (!c) out.imports.push(binding(n, m, "Side effect"));
      if (c?.name)
        out.imports.push(binding(c.name, m, "Default", c.name, "default", c.isTypeOnly));
      if (b && ts.isNamespaceImport(b))
        out.imports.push(binding(b, m, "Namespace", b.name, "*", c?.isTypeOnly));
      if (b && ts.isNamedImports(b))
        for (const e of b.elements)
          out.imports.push(
            binding(
              e,
              m,
              "Named",
              e.name,
              (e.propertyName ?? e.name).text,
              c?.isTypeOnly || e.isTypeOnly,
            ),
          );
    }
    if (ts.isExportDeclaration(n)) {
      const b = n.exportClause,
        m = n.moduleSpecifier;
      if (!b || ts.isNamespaceExport(b))
        out.exports.push(binding(n, m, "Star", b?.name, "*", n.isTypeOnly));
      else
        for (const e of b.elements) {
          const local = e.propertyName ?? e.name;
          if (m)
            out.exports.push({
              ...binding(e, m, "Re-export", e.name, local.text, e.isTypeOnly || n.isTypeOnly),
              target: lookup(e.name)?.id,
            });
          else
            publish(
              e,
              e.name.text,
              lookup(local),
              "Named export",
              e.isTypeOnly || n.isTypeOnly,
            );
        }
    }
    if (ts.isExportAssignment(n)) publish(n, "default", lookup(n.expression));
    if (
      ts.isBinaryExpression(n) &&
      n.operatorToken.kind === ts.SyntaxKind.EqualsToken &&
      ts.isPropertyAccessExpression(n.left) &&
      /^(module\.exports(\.\w+)?|exports\.\w+)$/.test(clip(n.left))
    ) {
      const name = clip(n.left) === "module.exports" ? "default" : n.left.name.text;
      publish(n, name, lookup(n.right), "CommonJS");
      if (ts.isObjectLiteralExpression(n.right))
        for (const p of n.right.properties)
          if (p.name)
            publish(
              p,
              clip(p.name),
              lookup(ts.isPropertyAssignment(p) ? p.initializer : p.name),
              "CommonJS",
            );
    }
    if (ts.isCallExpression(n)) {
      const dyn = n.expression.kind === ts.SyntaxKind.ImportKeyword;
      if (
        dyn ||
        (ts.isIdentifier(n.expression) &&
          n.expression.text === "require" &&
          !lookup(n.expression))
      ) {
        const local =
          ts.isVariableDeclaration(n.parent) && ts.isIdentifier(n.parent.name)
            ? n.parent.name
            : undefined;
        out.imports.push(binding(n, n.arguments[0], dyn ? "Dynamic" : "Require", local));
      }
    }
  }
  // Direct variable function initializers share the variable's public binding.
  const outbound = new Set(out.exports.map((e) => e.target));
  for (const s of out.symbols)
    if (s.modifiers.includes("export") && !outbound.has(s.id))
      out.exports.push({
        at: s.at,
        kind: "Declaration",
        local: s.default ? "default" : s.name,
        target: s.id,
        status: "resolved",
        text: s.signature,
        evidence: "Export modifier",
      });
  const dependencies = [...out.imports, ...out.exports.filter((e) => e.specifier)];
  for (const b of dependencies)
    if (b.status === "missing" || b.status === "computed" || b.status === "external")
      out.diagnostics.push({
        at: b.at,
        stage: "Modules",
        category: "warning",
        code: b.status,
        message: b.evidence + " · " + (b.specifier ?? b.text),
      });
  // Link only a direct const require to a single callable CommonJS default.
  const common = new Map<string, Binding[]>();
  for (const e of out.exports)
    if (e.kind === "CommonJS" && e.local === "default") {
      if (!common.has(e.at.path)) common.set(e.at.path, []);
      common.get(e.at.path)!.push(e);
    }
  const required = new Map<string, Declaration>();
  for (const b of out.imports)
    if (b.kind === "Require" && b.path && b.target) {
      const bindings = common.get(b.path);
      const dest = bindings?.length === 1 && byId.get(bindings[0]!.target ?? "");
      const local = byId.get(b.target);
      if (dest && local?.kind === "Constant") {
        required.set(local.id, dest);
        b.target = dest.id;
      } else b.target = undefined;
    }
  function origin(n: ts.Node) {
    const base = ts.isPropertyAccessExpression(n) ? n.expression : n;
    const decl = checker?.getSymbolAtLocation(base)?.declarations?.[0];
    const info = (decl && imports.get(decl)) || packages.get(lookup(base)?.id ?? "");
    if (info)
      return {
        source: info.source,
        name: ts.isPropertyAccessExpression(n) ? n.name.text : info.name,
      };
  }
  progress("Building reference index");
  for (const { node: n, owner } of work) {
    const p = n.parent;
    if (ts.isIdentifier(n)) {
      if (byNode.get(p) && "name" in p && p.name === n) continue;
      const local = lookup(n);
      const target = required.get(local?.id ?? "") ?? local;
      let kind = "Usage";
      if (ts.isImportSpecifier(p) || ts.isImportClause(p) || ts.isNamespaceImport(p))
        kind = "Import";
      else if (ts.isExportSpecifier(p) || ts.isExportAssignment(p)) kind = "Export";
      else if (ts.isExpressionWithTypeArguments(p) && ts.isHeritageClause(p.parent))
        kind = p.parent.token === ts.SyntaxKind.ImplementsKeyword ? "Implements" : "Extends";
      else if (ts.isTypeNode(p)) kind = "Type";
      else if (ts.isJsxOpeningElement(p) || ts.isJsxSelfClosingElement(p)) kind = "JSX";
      else if (ts.isJsxClosingElement(p)) continue;
      else if (ts.isCallExpression(p)) {
        kind = p.expression === n ? "Call" : "Argument";
        if (
          p.arguments[1] === n &&
          ts.isIdentifier(p.expression) &&
          ["test", "it"].includes(p.expression.text) &&
          !lookup(p.expression)
        )
          kind = "Test callback";
      } else if (ts.isNewExpression(p) && p.expression === n) kind = "New";
      else if (
        ts.isPropertyAccessExpression(p) &&
        p.name === n &&
        ts.isCallExpression(p.parent) &&
        p.parent.expression === p
      )
        kind = "Call";
      if (
        target ||
        (kind === "JSX" && /^[A-Z]/.test(n.text)) ||
        ["Extends", "Implements"].includes(kind)
      ) {
        out.refs.push({
          kind,
          at: at(n),
          target: target?.id,
          owner: owner?.id,
          status: target ? "resolved" : checker ? "unresolved" : "syntax",
          typeOnly:
            kind === "Type" ||
            kind === "Implements" ||
            (kind === "Extends" && owner?.kind === "Interface") ||
            (ts.isImportSpecifier(p) && (p.isTypeOnly || p.parent.parent.isTypeOnly)),
          text: clip(kind === "Call" || kind === "Argument" ? p : n),
          evidence: target ? "Checker declaration" : "No unique declaration",
        });
      }
    }
    if (!ts.isCallExpression(n) && !ts.isNewExpression(n)) continue;
    const expr = n.expression;
    if (
      expr.kind === ts.SyntaxKind.ImportKeyword ||
      (ts.isIdentifier(expr) && expr.text === "require" && !lookup(expr))
    )
      continue;
    const direct = lookup(expr);
    const cjs = required.get(direct?.id ?? "");
    let target = cjs ?? direct;
    const construct = ts.isNewExpression(n);
    const base = ts.isPropertyAccessExpression(expr) ? expr.expression : expr;
    const alias = checker?.getSymbolAtLocation(base);
    if (
      alias &&
      alias.flags & ts.SymbolFlags.Alias &&
      alias.declarations?.some(ts.isTypeOnlyImportOrExportDeclaration)
    )
      target = undefined;
    if (
      target &&
      !["Function", "Method", "Arrow", ...(construct ? ["Class"] : [])].includes(target.kind)
    )
      target = undefined;
    if (
      target &&
      ts.isPropertyAccessExpression(expr) &&
      checker?.getTypeAtLocation(expr.expression).isUnion()
    )
      target = undefined;
    const site: Site = {
      kind: construct ? "New" : "Call",
      at: at(n),
      owner: owner?.id,
      target: target?.id,
      text: clip(n),
      status: target ? "resolved" : checker ? "unresolved" : "syntax",
      evidence: target
        ? cjs
          ? "Static CommonJS default"
          : "Unique compiler binding"
        : "No unique callable binding",
    };
    out.calls.push({
      ...site,
      args: n.arguments?.length ?? 0,
      optional:
        (ts.isCallExpression(n) && !!n.questionDotToken) ||
        !!(n.flags & ts.NodeFlags.OptionalChain),
      awaited: ts.isAwaitExpression(p),
    });
  }
  return { ...ctx, origin, byId };
}
