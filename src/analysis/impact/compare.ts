import ts from "typescript";
import { supported, type Declaration, type Result } from "../semantic/model";
export type Revision = { r: Result; files: { path: string; code: string; hash: string }[] };
type File = Revision["files"][number];
export type Change = {
  scope: "File" | "Declaration";
  kind: "Added" | "Deleted" | "Modified" | "Renamed";
  detail:
    | "Signature"
    | "Implementation"
    | "Comment only"
    | "Formatting"
    | "Module"
    | "Contents"
    | "Identity";
  before?: string;
  after?: string;
  old?: string;
  next?: string;
  name: string;
  ambiguous?: boolean;
};
function group<T>(items: T[], key: (x: T) => string) {
  const map = new Map<string, T[]>();
  for (const x of items) {
    const k = key(x);
    if (!map.has(k)) map.set(k, []);
    map.get(k)!.push(x);
  }
  return map;
}
// Serialize the parsed shape and exact leaf tokens. Parsing distinguishes e.g. return followed by a line break.
function structure(f: File, decls: Declaration[]) {
  const sf = ts.createSourceFile(f.path, f.code, ts.ScriptTarget.Latest, true);
  const ranges = new Map(decls.map((d) => [d.at.start + ":" + d.at.end, d]));
  const parts: string[] = [],
    records = new Map<string, { start: number; end: number; header: number; name?: number }>();
  const modules: string[] = [],
    names = new Map(decls.flatMap((d) => (d.nameAt ? [[d.nameAt.start, d] as const] : [])));
  function walk(n: ts.Node, outer = false) {
    if (ts.isJSDoc(n) || n.kind === ts.SyntaxKind.EndOfFileToken) return;
    const start = n.getStart(sf),
      d =
        n.kind === ts.SyntaxKind.SyntaxList || ts.isSourceFile(n)
          ? undefined
          : ranges.get(start + ":" + n.end);
    const child = n.getChildren(sf);
    const token = JSON.stringify([
      n.kind,
      child.length ? null : ts.isJsxText(n) ? n.getFullText(sf) : n.getText(sf),
    ]);
    offsets.set(n, parts.length);
    const k = parts.length;
    parts.push(token);
    if (!outer && !d && n.kind !== ts.SyntaxKind.SyntaxList) modules.push(token);
    const name = names.get(start);
    if (name && name.nameAt?.end === n.end && records.has(name.id))
      records.get(name.id)!.name = k;
    if (d) records.set(d.id, { start: k, end: k, header: -1 });
    for (const c of child) {
      if (
        d &&
        ((ts.isFunctionLike(n) && "body" in n && c === n.body) ||
          (ts.isClassLike(n) && c.kind === ts.SyntaxKind.OpenBraceToken))
      )
        records.get(d.id)!.header = parts.length;
      walk(c, outer || !!d);
    }
    parts.push(")");
    if (d) {
      const record = records.get(d.id)!;
      record.end = parts.length;
      if (record.header < 0) {
        const init =
          ts.isVariableDeclaration(n) || ts.isPropertyDeclaration(n)
            ? n.initializer
            : undefined;
        if (init) {
          const body =
            ts.isArrowFunction(init) || ts.isFunctionExpression(init) ? init.body : init;
          record.header = offsets.get(body) ?? record.end;
        } else record.header = record.end;
      }
    }
  }
  const offsets = new Map<ts.Node, number>();
  walk(sf);
  const fingerprints = decls.map((d) => {
    const p = records.get(d.id),
      text = f.code.slice(d.at.start, d.at.end);
    const syntax = p ? parts.slice(p.start, p.end) : [text];
    const header = JSON.stringify([
      d.exported,
      d.default,
      d.modifiers,
      p ? parts.slice(p.start, p.header) : d.signature,
    ]);
    const shape = JSON.stringify(syntax);
    if (p?.name !== undefined) syntax[p.name - p.start] = "NAME";
    const rename =
      p?.name === undefined || d.anonymous
        ? ""
        : JSON.stringify([d.kind, d.qualified.slice(0, -d.name.length), d.modifiers, syntax]);
    return { d, text, header, shape, rename };
  });
  return { fingerprints, shape: parts.join(""), module: modules.join("") };
}
function trivia(a: string, b: string): Change["detail"] {
  return a.replace(/\s/g, "") === b.replace(/\s/g, "") ? "Formatting" : "Comment only";
}
export function compare(base: Revision, head: Revision) {
  if (base.r.repo !== head.r.repo || base.r.snapshot === head.r.snapshot)
    throw Error("Choose distinct snapshots of the same repository.");
  const changes: Change[] = [];
  const files = new Map(head.files.map((f) => [f.path, f])),
    paths = new Set(base.files.map((f) => f.path));
  const added = group(
    head.files.filter((f) => !paths.has(f.path)),
    (f) => f.hash,
  );
  const removed = group(
    base.files.filter((f) => !files.has(f.path)),
    (f) => f.hash,
  );
  const used = new Set<string>();
  const declared = (r: Result) =>
    group(
      r.symbols.filter((s) => s.kind !== "Parameter"),
      (d) => d.at.path,
    );
  const old = declared(base.r),
    next = declared(head.r);
  function pair(a?: File, b?: File, ambiguous = false) {
    if (b) used.add(b.path);
    if (a && b && a.path === b.path && a.hash === b.hash) return;
    const before = a?.path,
      after = b?.path,
      name = after ?? before!;
    const file: Change = {
      scope: "File",
      kind: !a ? "Added" : !b ? "Deleted" : before !== after ? "Renamed" : "Modified",
      name,
      before,
      after,
      ambiguous,
      detail: "Contents",
    };
    changes.push(file);
    const left = a && supported.test(a.path) ? structure(a, old.get(a.path) ?? []) : undefined;
    const right =
      b && supported.test(b.path) ? structure(b, next.get(b.path) ?? []) : undefined;
    if (a && b && before === after) {
      if (
        !left ||
        !right ||
        left.module !== right.module ||
        /@ts-(ignore|expect-error|nocheck|check)|<reference\s/.test(a.code + b.code)
      )
        file.detail = "Module";
      else if (left.shape === right.shape) file.detail = trivia(a.code, b.code);
    }
    const l = left?.fingerprints ?? [],
      r = right?.fingerprints ?? [];
    const key = (x: (typeof l)[number]) => JSON.stringify([x.d.kind, x.d.qualified]);
    const lg = group(l, key),
      rg = group(r, key),
      matched = new Set<(typeof l)[number]>();
    const ls = group(
        l.filter((x) => !rg.has(key(x))),
        (x) => x.rename,
      ),
      rs = group(
        r.filter((x) => !lg.has(key(x))),
        (x) => x.rename,
      );
    for (const x of l) {
      const k = key(x),
        direct = rg.get(k),
        renamed = x.rename ? rs.get(x.rename) : undefined;
      const y =
        direct?.length === 1 && lg.get(k)?.length === 1
          ? direct[0]
          : !direct && renamed?.length === 1 && ls.get(x.rename)?.length === 1
            ? renamed[0]
            : undefined;
      if (y) matched.add(y);
      if (y && x.text === y.text && x.header === y.header && before === after) continue;
      const rename = y && (k !== key(y) || before !== after);
      changes.push({
        scope: "Declaration",
        kind: !y ? "Deleted" : rename ? "Renamed" : "Modified",
        detail:
          !y || rename
            ? "Identity"
            : x.header !== y.header
              ? "Signature"
              : x.shape !== y.shape
                ? "Implementation"
                : trivia(x.text, y.text),
        name: rename ? x.d.qualified + " → " + y.d.qualified : x.d.qualified,
        before,
        after,
        old: x.d.id,
        next: y?.d.id,
        ambiguous: ambiguous || (!y && !!(direct || renamed)),
      });
    }
    for (const y of r)
      if (!matched.has(y))
        changes.push({
          scope: "Declaration",
          kind: "Added",
          detail: "Identity",
          name: y.d.qualified,
          before,
          after,
          next: y.d.id,
          ambiguous: ambiguous || lg.has(key(y)) || !!(y.rename && ls.has(y.rename)),
        });
  }
  for (const a of base.files) {
    const b = files.get(a.path),
      candidates = added.get(a.hash);
    const match =
      !b && candidates?.length === 1 && removed.get(a.hash)?.length === 1
        ? candidates[0]
        : undefined;
    pair(a, b ?? match, !b && !match && !!candidates);
  }
  for (const b of head.files) if (!used.has(b.path)) pair(undefined, b, removed.has(b.hash));
  return changes;
}
