import ts from "typescript";
import { supported, type Input, type Progress, type Diagnostic, type Span } from "./model";

export function normalize(raw: string, base = "/") {
  const path = raw.replaceAll("\\", "/");
  if (/[:\0]|^\/\//.test(path)) return;
  const parts: string[] = [];
  for (const part of (path.startsWith("/") ? path : base + "/" + path).split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") {
      if (!parts.pop()) return;
    } else parts.push(part);
  }
  return "/" + parts.join("/");
}
const dir = (p: string) => p.slice(0, p.lastIndexOf("/")) || "/";
export function virtual(input: Input) {
  const files = new Map<string, Input["files"][number]>(),
    dirs = new Set(["/"]);
  for (const f of input.files) {
    const path = normalize(f.path);
    if (!path || path === "/" || files.has(path) || typeof f.code !== "string")
      throw Error("Invalid virtual file");
    files.set(path, f);
    for (let d = dir(path); !dirs.has(d); d = dir(d)) dirs.add(d);
  }
  const get = (p: string) => files.get(normalize(p) ?? "");
  const paths = [...files.keys()].filter((p) => supported.test(p)).sort();
  return {
    files,
    paths,
    get,
    getCurrentDirectory: () => "/",
    fileExists: (p: string) => !!get(p),
    readFile: (p: string) => get(p)?.code,
    directoryExists: (p: string) => dirs.has(normalize(p) ?? ""),
  };
}
const record = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);
const strings = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((x) => typeof x === "string");
type Config = {
  base?: string;
  paths?: ts.MapLike<string[]>;
  jsx?: string;
  resolution?: string;
  path?: string;
  include?: string[];
  exclude?: string[];
};
const defaults: ts.CompilerOptions = {
  allowJs: true,
  checkJs: true,
  noEmit: true,
  noLib: true,
  types: [],
  skipLibCheck: true,
  jsx: ts.JsxEmit.Preserve,
  target: ts.ScriptTarget.Latest,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  moduleDetection: ts.ModuleDetectionKind.Force,
};
export function prepare(
  input: Input,
  semantic: boolean,
  progress: Progress,
  diagnostics: Diagnostic[],
  trees?: Map<string, ts.SourceFile>,
) {
  progress("Preparing virtual filesystem");
  const fs = virtual(input);
  const sources = new Map<string, ts.SourceFile>();
  const configs = new Map<string, Config>(),
    packages = new Map<string, string>();
  function span(sf: ts.SourceFile, start = 0, end = 0): Span {
    const a = sf.getLineAndCharacterOfPosition(start),
      b = sf.getLineAndCharacterOfPosition(end);
    return {
      repo: input.repo,
      snapshot: input.snapshot,
      file: fs.get(sf.fileName)!.id,
      path: sf.fileName.slice(1),
      start,
      end,
      line: a.line + 1,
      column: a.character + 1,
      endLine: b.line + 1,
      endColumn: b.character + 1,
    };
  }
  const warn = (path: string, message: string) =>
    diagnostics.push({
      stage: "Configuration",
      category: "warning",
      code: "CONFIG",
      message,
      at: {
        repo: input.repo,
        snapshot: input.snapshot,
        path: path.slice(1),
        file: fs.get(path)!.id,
        line: 1,
        column: 1,
        start: 0,
        endLine: 1,
        endColumn: 1,
        end: 0,
      },
    });
  progress("Reading project configuration");
  function json(path: string) {
    const parsed = ts.parseConfigFileTextToJson(path, fs.readFile(path) ?? "");
    const data: unknown = parsed.config;
    if (!parsed.error && record(data)) return data;
    warn(path, "Invalid JSON configuration");
    return {};
  }
  function config(path: string, stack: string[] = []): Config {
    const cached = configs.get(path);
    if (cached) return cached;
    if (stack.length >= 12 || stack.includes(path)) {
      warn(path, "Cyclic or deep configuration");
      return {};
    }
    const data = json(path),
      root = dir(path);
    let c: Config = {};
    if (data.extends) {
      const p =
        typeof data.extends === "string" && data.extends.startsWith(".")
          ? normalize(data.extends, root)
          : undefined;
      const parent = p && (p.endsWith(".json") ? p : p + ".json");
      if (parent && fs.fileExists(parent)) c = { ...config(parent, [...stack, path]) };
      else warn(path, "Missing or unsupported extends");
    }
    c.path = path.slice(1);
    const o = record(data.compilerOptions) ? data.compilerOptions : {};
    if (o.plugins || data.references) warn(path, "Plugins and project references ignored");
    if (typeof o.baseUrl === "string") {
      c.base = normalize(o.baseUrl, root);
      if (!c.base) warn(path, "Invalid baseUrl");
    }
    if (record(o.paths)) {
      c.paths = Object.create(null) as ts.MapLike<string[]>;
      for (const [key, list] of Object.entries(o.paths).slice(0, 128)) {
        if (!strings(list) || key.split("*").length > 2) {
          warn(path, "Unsupported path mapping");
          continue;
        }
        c.paths[key] = list
          .slice(0, 16)
          .map((x) => normalize(x, c.base ?? root))
          .filter((x): x is string => !!x);
      }
    }
    if (typeof o.jsx === "string") c.jsx = o.jsx.toLowerCase();
    if (typeof o.moduleResolution === "string") {
      c.resolution = o.moduleResolution.toLowerCase();
      if (!["bundler", "node16", "nodenext"].includes(c.resolution))
        warn(path, "Using bundler lookup for unsupported module resolution");
    }
    for (const k of ["include", "exclude"] as const)
      if (strings(data[k])) c[k] = data[k].map((x) => normalize(x, root) ?? "");
    configs.set(path, c);
    return c;
  }
  for (const path of fs.files.keys()) {
    if (path.endsWith("/package.json")) {
      const pkg = json(path);
      if (typeof pkg.name === "string" && typeof (pkg.module ?? pkg.main) === "string") {
        const entry = normalize(String(pkg.module ?? pkg.main), dir(path));
        if (entry && !pkg.name.startsWith(".") && !pkg.name.startsWith("/"))
          packages.set(pkg.name, entry);
      }
    }
    if (/\/(ts|js)config.json$/.test(path)) config(path);
  }
  if (!configs.size)
    diagnostics.push({
      code: "DEFAULTS",
      stage: "Configuration",
      category: "warning",
      message: "No project config. Using virtual bundler defaults.",
    });
  const settings = new Map<string, Config>();
  const match = (p: string, s: string) =>
    !!s &&
    (p === s ||
      p.startsWith(s + "/") ||
      (s.endsWith("/**/*") && p.startsWith(s.slice(0, -4))) ||
      (s.endsWith("/**") && p.startsWith(s.slice(0, -2))));
  for (const path of fs.paths) {
    for (let root = dir(path); ; root = dir(root)) {
      const prefix = root === "/" ? "" : root;
      const c =
        configs.get(prefix + "/tsconfig.json") ?? configs.get(prefix + "/jsconfig.json");
      if (c) {
        if (
          !c.exclude?.some((x) => match(path, x)) &&
          (!c.include ||
            c.include.some((x) => match(path, x) || (x.includes("*") && !x.endsWith("/**/*"))))
        )
          settings.set(path, c);
        break;
      }
      if (root === "/") break;
    }
  }
  const cache = new Map<string, ts.ResolvedModuleFull | undefined>();
  function resolve(name: string, from: string) {
    const key = JSON.stringify([from, name]);
    if (cache.has(key)) return cache.get(key);
    const c = settings.get(from);
    const options = {
      ...defaults,
      baseUrl: c?.base,
      paths: c?.paths,
      moduleResolution:
        c?.resolution === "node16"
          ? ts.ModuleResolutionKind.Node16
          : c?.resolution === "nodenext"
            ? ts.ModuleResolutionKind.NodeNext
            : defaults.moduleResolution,
    };
    const spec = name.replaceAll("\\", "/");
    const safe =
      ((!spec.startsWith(".") && !spec.startsWith("/")) || normalize(spec, dir(from))) &&
      !spec.includes(":");
    const result = safe
      ? ts.resolveModuleName(packages.get(spec) ?? spec, from, options, fs).resolvedModule
      : undefined;
    const found =
      result &&
      supported.test(result.resolvedFileName) &&
      fs.fileExists(result.resolvedFileName)
        ? result
        : undefined;
    cache.set(key, found);
    return found;
  }
  progress("Initializing TypeScript compiler");
  const host: ts.CompilerHost = {
    ...fs,
    getSourceFile: (p) => sources.get(p),
    getDefaultLibFileName: () => "",
    getCurrentDirectory: () => "/",
    getCanonicalFileName: (p) => p,
    useCaseSensitiveFileNames: () => true,
    getNewLine: () => "\n",
    writeFile: () => {
      throw Error("Read only");
    },
    resolveModuleNameLiterals: (names, from) =>
      names.map((n) => ({ resolvedModule: resolve(n.text, from) })),
  };
  progress("Parsing source files", 0, fs.paths.length);
  for (const p of fs.paths) {
    try {
      const jsx = settings.get(p)?.jsx;
      const kind =
        /\.jsx$/i.test(p) || (/\.[cm]?js$/i.test(p) && jsx)
          ? ts.ScriptKind.JSX
          : /\.tsx$/i.test(p)
            ? ts.ScriptKind.TSX
            : /\.[cm]?js$/i.test(p)
              ? ts.ScriptKind.JS
              : ts.ScriptKind.TS;
      const cached = trees?.get(p);
      const sf =
        cached && cached.text === fs.readFile(p)
          ? cached
          : ts.createSourceFile(p, fs.readFile(p)!, ts.ScriptTarget.Latest, true, kind);
      trees?.set(p, sf);
      sources.set(p, sf);
      // SourceFile.parseDiagnostics is not public. Use the program's syntactic API below.
    } catch {
      diagnostics.push({
        code: "PARSE",
        stage: "Parsing",
        category: "error",
        message: "Unable to parse " + p,
      });
    }
    progress("Parsing source files", sources.size, fs.paths.length);
  }
  if (!sources.size) throw Error("No supported source");
  const program = ts.createProgram(
    [...sources.keys()],
    semantic ? defaults : { ...defaults, noResolve: true },
    host,
  );
  const broken = new Set<string>();
  for (const d of program.getSyntacticDiagnostics()) {
    const start = d.start ?? 0;
    if (d.file) broken.add(d.file.fileName);
    diagnostics.push({
      code: "TS" + d.code,
      category: "error",
      stage: "Parsing",
      message: ts.flattenDiagnosticMessageText(d.messageText, "\n").slice(0, 300),
      at: d.file ? span(d.file, start, start + (d.length ?? 0)) : undefined,
    });
  }
  return {
    sources,
    span,
    resolve,
    settings,
    broken,
    fs,
    checker: semantic ? program.getTypeChecker() : undefined,
  };
}
