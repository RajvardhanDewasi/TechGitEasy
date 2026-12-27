import { windows } from "./windows";
import ts from "typescript";
import type { prepare } from "./host";
import type { Declaration, Kind, Progress, Records } from "./model";
export const clip = (n?: ts.Node) =>
  n ? n.getSourceFile().text.slice(n.getStart(), Math.min(n.end, n.getStart() + 180)) : "";
export const callable = (n: ts.Node) =>
  ts.isFunctionDeclaration(n) ||
  ts.isArrowFunction(n) ||
  ts.isFunctionExpression(n) ||
  ts.isMethodDeclaration(n) ||
  ts.isConstructorDeclaration(n) ||
  ts.isGetAccessorDeclaration(n) ||
  ts.isSetAccessorDeclaration(n);
function category(n: ts.Node): Kind | undefined {
  if (ts.isFunctionDeclaration(n) || ts.isFunctionExpression(n)) return "Function";
  if (ts.isArrowFunction(n)) return "Arrow";
  if (ts.isMethodDeclaration(n) || ts.isMethodSignature(n)) return "Method";
  if (ts.isConstructorDeclaration(n)) return "Constructor";
  if (ts.isGetAccessorDeclaration(n)) return "Getter";
  if (ts.isSetAccessorDeclaration(n)) return "Setter";
  if (ts.isClassLike(n)) return "Class";
  if (ts.isTypeAliasDeclaration(n)) return "Type";
  if (ts.isInterfaceDeclaration(n)) return "Interface";
  if (ts.isEnumDeclaration(n)) return "Enum";
  if (ts.isModuleDeclaration(n)) return "Namespace";
  if (ts.isPropertyDeclaration(n) || ts.isPropertySignature(n)) return "Property";
  if (ts.isParameter(n)) return "Parameter";
  if (ts.isBindingElement(n)) return "Variable";
  if (ts.isVariableDeclaration(n)) {
    if (
      !ts.isIdentifier(n.name) ||
      (n.initializer && (callable(n.initializer) || ts.isClassExpression(n.initializer)))
    )
      return;
    return n.parent.flags & ts.NodeFlags.Const ? "Constant" : "Variable";
  }
}
export function extract(
  host: ReturnType<typeof prepare>,
  out: Records,
  progress: Progress,
  prior?: Map<string, Declaration>,
) {
  const { checker, span, sources } = host;
  // The checker can pick the first of two conflicting star exports on invalid input.
  // Suppress such bindings unless the barrel explicitly names the winner.
  const ambiguous = new Set<ts.Symbol>();
  if (checker)
    for (const sf of sources.values()) {
      const stars = sf.statements
        .filter(ts.isExportDeclaration)
        .filter((e) => !e.exportClause && e.moduleSpecifier);
      if (stars.length < 2) continue;
      const seen = new Map<string, ts.Symbol>();
      const explicit = new Set<string>();
      for (const statement of sf.statements) {
        if (
          ts.isExportDeclaration(statement) &&
          statement.exportClause &&
          ts.isNamedExports(statement.exportClause)
        )
          for (const e of statement.exportClause.elements) explicit.add(e.name.text);
      }
      for (const star of stars) {
        const mod = checker.getSymbolAtLocation(star.moduleSpecifier!);
        if (!mod) continue;
        for (const value of checker.getExportsOfModule(mod)) {
          if (value.name === "default" || explicit.has(value.name)) continue;
          const resolved =
            value.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(value) : value;
          const previous = seen.get(value.name);
          if (previous && previous !== resolved) {
            ambiguous.add(previous);
            ambiguous.add(resolved);
          }
          seen.set(value.name, resolved);
        }
      }
    }
  const byNode = new Map<ts.Node, Declaration>(),
    byId = new Map<string, Declaration>();
  const work: { node: ts.Node; owner?: Declaration }[] = [];
  const at = (n: ts.Node) => span(n.getSourceFile(), n.getStart(), n.end);
  function lookup(n: ts.Node | undefined): Declaration | undefined {
    if (!n || !checker) return;
    const direct = byNode.get(n);
    if (direct) return direct;
    let sym = checker.getSymbolAtLocation(ts.isPropertyAccessExpression(n) ? n.name : n);
    if (ts.isShorthandPropertyAssignment(n.parent))
      sym = checker.getShorthandAssignmentValueSymbol(n.parent);
    if (sym && sym.flags & ts.SymbolFlags.Alias) {
      sym = checker.getAliasedSymbol(sym);
      if (ambiguous.has(sym)) return;
    }
    const ds = sym?.declarations;
    if (ds?.length === 1) return byNode.get(ds[0]!);
  }
  const measure = windows(out, span);
  let total = 0;
  progress("Extracting declarations", 0, sources.size);
  for (const sf of sources.values()) {
    const nodes: Record<string, number> = Object.create(null);
    const path = sf.fileName.slice(1);
    out.files.push({
      path,
      id: host.fs.get(path)!.id,
      size: measure(sf),
      parsed: !host.broken.has(sf.fileName),
      nodes,
      config: host.settings.get(sf.fileName)?.path,
    });
    function walk(
      n: ts.Node,
      parent?: Declaration,
      depth = 0,
      scope = "module",
      nesting = 0,
      fnOwner?: Declaration,
    ) {
      if (++total > 700000 || depth > 512 || out.symbols.length > 40000)
        throw new RangeError("AST limit");
      const key = ts.isVariableStatement(n)
        ? "VariableStatement"
        : ts.isForOfStatement(n)
          ? "ForOfStatement"
          : ts.SyntaxKind[n.kind]!;
      nodes[key] = (nodes[key] ?? 0) + 1;
      let owner = parent;
      const kind = category(n);
      if (kind && ts.isPropertyDeclaration(n) && n.initializer && callable(n.initializer)) {
        ts.forEachChild(n, (child) => walk(child, owner, depth + 1, scope, nesting, fnOwner));
        return;
      }
      if (kind) {
        const bound =
          (callable(n) || ts.isClassExpression(n)) &&
          (ts.isVariableDeclaration(n.parent) ||
            ts.isPropertyDeclaration(n.parent) ||
            ts.isPropertyAssignment(n.parent)) &&
          n.parent.initializer === n
            ? n.parent
            : undefined;
        const named = n as ts.NamedDeclaration;
        const anchor = bound ?? named;
        const loc = at(anchor),
          start = loc.start,
          fn = callable(n) ? n : undefined,
          body = fn?.body;
        const cached = prior?.get(JSON.stringify([path, start, kind]));
        let s: Declaration;
        if (cached) {
          const { name, modifiers } = cached;
          s = {
            ...cached,
            at: loc,
            nameAt: anchor.name ? at(anchor.name) : undefined,
            id: JSON.stringify([loc.snapshot, path, scope, name, start, kind]),
            parent: parent?.id,
            exported: modifiers.includes("export"),
            default: modifiers.includes("default"),
            roles: [],
            evidence: [ts.SyntaxKind[n.kind]!],
          };
        } else {
          const statement =
            ts.isVariableDeclaration(anchor) && ts.isVariableStatement(anchor.parent.parent)
              ? anchor.parent.parent
              : anchor;
          const mods = (node: ts.Node) =>
            ts.canHaveModifiers(node)
              ? (ts.getModifiers(node)?.map((m) => m.getText()) ?? [])
              : [];
          const modifiers = [...new Set([...mods(statement), ...mods(n)])];

          const anonymous = !anchor.name && !ts.isConstructorDeclaration(n);
          const name =
            clip(anchor.name) ||
            (anonymous
              ? modifiers.includes("default")
                ? "default"
                : "<anonymous@" + loc.line + ":" + loc.column + ">"
              : "constructor");
          const qualified = ((parent?.qualified ? parent.qualified + "." : "") + name).slice(
            -500,
          );

          const signature = sf.text
            .slice(start, Math.min(start + 220, body?.getStart() ?? anchor.end))
            .trim();
          const doc = ts.getJSDocCommentsAndTags(statement)[0];
          s = {
            at: loc,
            nameAt: anchor.name ? at(anchor.name) : undefined,
            id: JSON.stringify([loc.snapshot, path, scope, name, start, kind]),
            logical: JSON.stringify([path, qualified, kind]),
            name,
            qualified,
            scope,
            parent: parent?.id,
            kind,
            anonymous,
            modifiers,
            async: modifiers.includes("async"),
            generator: !!fn?.asteriskToken,
            parameters: fn?.parameters.map(clip) ?? [],
            generics:
              "typeParameters" in n
                ? ((n as ts.FunctionDeclaration).typeParameters?.map(clip) ?? [])
                : [],
            returns: clip(fn?.type) || undefined,
            type:
              "type" in anchor
                ? clip((anchor as ts.VariableDeclaration).type) || undefined
                : undefined,
            docs: clip(doc) || undefined,
            signature,
            lines: loc.endLine - loc.line + 1,
            exported: modifiers.includes("export"),
            default: modifiers.includes("default"),
            roles: [],
            evidence: [ts.SyntaxKind[n.kind]!],
          };
        }
        if (fn) {
          nesting = 0;
          fnOwner = s;
          if (body) s.metrics = { complexity: 1, nesting: 0 };
        }
        byNode.set(n, s);
        byNode.set(anchor, s);
        byId.set(s.id, s);
        out.symbols.push(s);
        if (
          callable(n) ||
          ts.isClassLike(n) ||
          ts.isModuleDeclaration(n) ||
          ts.isInterfaceDeclaration(n) ||
          ts.isTypeAliasDeclaration(n)
        ) {
          owner = s;
          scope = s.qualified + "@" + start;
        }
      }
      if (fnOwner?.metrics) {
        const branch =
          ts.isIfStatement(n) ||
          ts.isIterationStatement(n, false) ||
          ts.isCatchClause(n) ||
          ts.isConditionalExpression(n);
        if (branch || ts.isCaseClause(n)) fnOwner.metrics.complexity++;
        if (branch || ts.isSwitchStatement(n)) {
          nesting++;
          fnOwner.metrics.nesting = Math.max(nesting, fnOwner.metrics.nesting);
        }
      }
      if (ts.isBlock(n) || ts.isSourceFile(n) || ts.isCaseOrDefaultClause(n)) {
        let stopped = false;
        for (const statement of n.statements) {
          if (
            stopped &&
            !ts.isFunctionDeclaration(statement) &&
            !ts.isTypeAliasDeclaration(statement) &&
            !ts.isInterfaceDeclaration(statement)
          ) {
            if ((out.observations?.length ?? 0) < 2000)
              (out.observations ??= []).push({ at: at(statement), owner: fnOwner?.id });
            else out.limited = true;
            break;
          }
          if (
            ts.isReturnStatement(statement) ||
            ts.isThrowStatement(statement) ||
            ts.isBreakStatement(statement) ||
            ts.isContinueStatement(statement)
          )
            stopped = true;
        }
      }
      if (ts.isBlock(n)) scope = (owner?.qualified ?? "module") + "@" + n.getStart();
      if (
        ts.isIdentifier(n) ||
        ts.isCallExpression(n) ||
        ts.isNewExpression(n) ||
        ts.isImportDeclaration(n) ||
        ts.isExportDeclaration(n) ||
        ts.isExportAssignment(n) ||
        ts.isBinaryExpression(n) ||
        kind ||
        ts.isReturnStatement(n)
      )
        work.push({ node: n, owner: parent });
      ts.forEachChild(n, (child) => walk(child, owner, depth + 1, scope, nesting, fnOwner));
    }
    walk(sf);
    progress("Extracting declarations", out.files.length, sources.size);
  }
  return { work, byNode, byId, at, lookup, host, out };
}
export type Context = ReturnType<typeof extract>;
