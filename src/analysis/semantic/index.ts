import {
  supported,
  engine,
  type Result,
  type Site,
  type Input,
  type Declaration,
} from "./model";
export function valid(r: Result, p: Input) {
  if (
    !r ||
    r.version !== engine ||
    r.snapshot !== p.snapshot ||
    r.repo !== p.repo ||
    r.manifest !== p.manifest ||
    !Array.isArray(r.symbols) ||
    !Array.isArray(r.files) ||
    !r.stats
  )
    return false;
  const files = new Map(p.files.map((f) => [f.path, f]));
  const expected = new Set(p.files.filter((f) => supported.test(f.path)).map((f) => f.path));
  if (
    expected.size !== r.files.length ||
    r.files.some((f) => !f || !expected.delete(f.path) || files.get(f.path)?.id !== f.id)
  )
    return false;
  const ids = new Set(r.symbols.map((s) => s?.id));
  return (
    ids.size === r.symbols.length &&
    r.symbols.every((s) => typeof s?.id === "string") &&
    r.symbols.every(
      (s) =>
        typeof s.qualified === "string" &&
        Array.isArray(s.roles) &&
        Array.isArray(s.evidence) &&
        (!s.parent || ids.has(s.parent)),
    ) &&
    [
      r.symbols,
      r.calls,
      r.refs,
      r.imports,
      r.exports,
      r.routes,
      r.requests,
      r.operations,
      r.diagnostics,
    ].every(
      (rows) =>
        Array.isArray(rows) &&
        rows.every((row) => {
          if (!row || typeof row !== "object") return false;
          const f = files.get(row.at?.path ?? "");
          return (
            ((!row.at && "code" in row) ||
              (f &&
                row.at &&
                row.at.file === f.id &&
                row.at.repo === p.repo &&
                row.at.snapshot === p.snapshot &&
                Number.isSafeInteger(row.at.start) &&
                Number.isSafeInteger(row.at.end) &&
                row.at.start >= 0 &&
                row.at.end >= row.at.start &&
                row.at.end <= f.code.length)) &&
            (!("target" in row) || !row.target || ids.has(row.target)) &&
            (!("owner" in row) || !row.owner || ids.has(row.owner))
          );
        }),
    )
  );
}
function group<T>(rows: T[], key: (v: T) => string | undefined) {
  const map = new Map<string, T[]>();
  for (const row of rows) {
    const k = key(row);
    if (!k) continue;
    if (!map.has(k)) map.set(k, []);
    map.get(k)!.push(row);
  }
  return (id: string) => map.get(id) ?? [];
}
export function createIndex(r: Result) {
  const byId = new Map(r.symbols.map((s) => [s.id, s]));
  const findReferences = group(r.refs, (x) => x.target);
  const sites = group(r.refs, (x) => x.at.path);
  const getSymbolsForFile = group(r.symbols, (x) => x.at.path);
  const unresolved = [
    ...r.calls.filter((c) => !c.target),
    ...r.imports.filter((b) => ["computed", "missing"].includes(b.status)),
    ...r.refs.filter((x) => x.status === "unresolved"),
  ];
  return {
    getSymbolById: (id: string) => byId.get(id),
    findReferences,
    getSymbolsForFile,
    getImportsForFile: group(r.imports, (x) => x.at.path),
    getExportsForFile: group(r.exports, (x) => x.at.path),
    getCallSites: group(r.calls, (x) => x.at.path),
    getUnresolvedReferences: () => unresolved,
    getSourceLocation: (id: string) => byId.get(id)?.at,
    findDefinition: (site: Site) => byId.get(site.target ?? ""),
    atPosition: (path: string, line: number, column: number) => {
      const on = (s: Pick<Declaration, "at">) =>
        line >= s.at.line &&
        line <= s.at.endLine &&
        (line > s.at.line || column >= s.at.column) &&
        (line < s.at.endLine || column < s.at.endColumn);
      const ref = sites(path).find(on);
      return ref
        ? byId.get(ref.target ?? "")
        : getSymbolsForFile(path).find((s) => s.nameAt && on({ at: s.nameAt }));
    },
    searchSymbols: (q: string, kind: string, exported: boolean) =>
      r.symbols.filter(
        (s) =>
          (!exported || s.exported) &&
          (!kind ||
            s.kind === kind ||
            s.roles.includes(kind) ||
            (kind === "Function" && s.kind === "Arrow")) &&
          (s.qualified + " " + s.at.path).toLowerCase().includes(q.toLowerCase()),
      ),
  };
}
export type Index = ReturnType<typeof createIndex>;
