import { appConfig } from "@/config/app";
export const limits = appConfig.limits;
export class Problem extends Error {}
export function fail(reason: string): never {
  throw new Problem(reason);
}
export type Candidate = { path: string; data?: Uint8Array; skip?: string };
export function checkPaths(entries: { path: string; directory: boolean }[]) {
  if (entries.length > limits.archiveEntries) fail("More than 5,000 entries.");
  const seen = new Set<string>(),
    files = new Set<string>(),
    dirs = new Set<string>();
  return entries.map((e) => {
    const path = e.path
      .replaceAll("\\", "/")
      .normalize("NFC")
      .replace(e.directory ? /\/$/ : /$/, "");
    const parts = path.split("/");
    if (
      path.length > 512 ||
      parts.length - Number(!e.directory) > limits.directoryDepth ||
      /[\p{Cc}\p{Cf}:<>|?*]/u.test(path) ||
      parts.some(
        (p) => !p || /[. ]$/.test(p) || /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(p),
      )
    )
      fail("Unsafe path or directory depth exceeds 50.");
    const key = path.toLowerCase();
    if (seen.has(key) || (!e.directory && dirs.has(key)))
      fail("Duplicate or conflicting file paths.");
    seen.add(key);
    if (!e.directory) files.add(key);
    for (let i = 1; i < parts.length; i++) {
      const parent = parts.slice(0, i).join("/").toLowerCase();
      if (files.has(parent)) fail("Conflicting path.");
      dirs.add(parent);
    }
    return path;
  });
}
export const ignored =
  /^(node_modules|\.git|\.svn|\.next|dist|build|coverage|\.cache|\.turbo|\.vercel|\.idea|\.vscode|vendor|__pycache__|\.pytest_cache|\.?venv|env|__macosx|target|out|generated|\.yarn|\.pnpm|\.ssh|\.aws)$/i;
const extensions: Record<string, string> = {
  js: "JavaScript",
  mjs: "JavaScript",
  cjs: "JavaScript",
  jsx: "JSX",
  ts: "TypeScript",
  mts: "TypeScript",
  cts: "TypeScript",
  tsx: "TSX",
  json: "JSON",
  html: "HTML",
  css: "CSS",
  scss: "SCSS",
  md: "Markdown",
  markdown: "Markdown",
  sql: "SQL",
  prisma: "Prisma",
  yml: "YAML",
  yaml: "YAML",
  txt: "Text",
  py: "Python",
  java: "Java",
  c: "C",
  cpp: "C++",
  dart: "Dart",
  go: "Go",
  rs: "Rust",
  php: "PHP",
  vue: "Vue",
  svelte: "Svelte",
};
export function category(path: string) {
  const parts = path.split("/"),
    name = parts.pop()!,
    ext = name.split(".").pop()!.toLowerCase();
  if (
    parts.some((p) => ignored.test(p)) ||
    /(^|\/)(\.env|\.npmrc|\.netrc|id_rsa|id_ed25519)|credential|secret|password|private[-_]?key|service[-_]?account|\.pem$|\.p12$|\.pfx$|\.key$|\.min\.|\.bundle\.|lock\.json$/i.test(
      path,
    )
  )
    return { skip: "Ignored or sensitive" };
  const language = Object.hasOwn(extensions, ext)
    ? extensions[ext]
    : /^readme$/i.test(name)
      ? "Markdown"
      : /^dockerfile$/i.test(name)
        ? "Dockerfile"
        : undefined;
  if (!language) return { skip: "Unsupported or binary" };
  const kind = /(^|[./_-])(__tests__|tests?|spec|e2e)([./_-]|$)/i.test(path)
    ? "Test"
    : /\.config\.|^dockerfile$/i.test(name) || ["JSON", "YAML", "Prisma"].includes(language)
      ? "Config"
      : language === "Markdown"
        ? "Documentation"
        : ["CSS", "SCSS"].includes(language)
          ? "Styles"
          : language === "Text"
            ? "Text"
            : "Source";
  return { language, kind, ext, name };
}
export async function digest(data: Uint8Array | string) {
  const hash = await crypto.subtle.digest(
    "SHA-256",
    typeof data === "string" ? new TextEncoder().encode(data) : new Uint8Array(data),
  );
  return Array.from(new Uint8Array(hash), (x) => x.toString(16).padStart(2, "0")).join("");
}
export type TextFile = {
  id: string;
  path: string;
  name: string;
  ext: string;
  language: string;
  kind: string;
  bytes: number;
  lines: number;
  blank: number;
  code: string;
  hash: string;
};
export async function scan(items: Candidate[], progress: (n: number, skipped: number) => void) {
  const files: TextFile[] = [],
    skips: { path: string; reason: string }[] = [];
  let bytes = 0;
  for (const [i, { path, data, skip }] of items
    .sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
    .entries()) {
    const type = category(path);
    let code = "";
    let reason = skip || type.skip;
    if (!reason && data) {
      if (data.length > limits.sourceFileBytes) fail("Individual file exceeds 500 KB.");
      try {
        code = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(data);
      } catch {
        reason = "Invalid UTF-8";
      }
      if (
        [...code.slice(0, 8192)].some((c) => c.charCodeAt(0) < 32 && !"\t\r\n\f".includes(c)) ||
        code.includes("\0") ||
        code.startsWith("PK\u0003\u0004") ||
        code.startsWith("MZ\u0090")
      )
        reason = "Binary";
      if (
        /-----BEGIN [^\n]*PRIVATE KEY-----|gh[pousr]_[\w]{20}|AKIA[A-Z0-9]{16}|(?:password|api[_-]?key|secret|access[_-]?token)["']?\s*[:=]\s*["'][^"'\n]{6}/i.test(
          code,
        )
      )
        reason = "Possible credential";
    }
    if (reason || !data || !type.language)
      skips.push({ path, reason: reason ?? "Missing bytes" });
    else {
      bytes += data.length;
      if (files.length >= limits.sourceFiles || bytes > limits.expandedBytes)
        fail("Supported file or byte limit exceeded.");
      const lines = code ? code.split(/\r\n?|\n/) : [];
      if (lines.at(-1) === "") lines.pop();
      files.push({
        ...type,
        id: await digest(path),
        path,
        bytes: data.length,
        code,
        hash: await digest(data),
        lines: lines.length,
        blank: lines.filter((l) => !l.trim()).length,
      });
    }
    progress(i + 1, skips.length);
  }
  if (!files.length) fail("No supported UTF-8 files found. Check exclusions or try a ZIP.");
  const manifest = await digest(JSON.stringify(files.map((f) => [f.path, f.hash])));
  return { files, skips, bytes, manifest };
}
export type Folder = {
  path: string;
  name: string;
  children: Folder[];
  files: string[];
  count: number;
  bytes: number;
};
export function tree(files: TextFile[]) {
  const folder = (path: string, name: string): Folder => ({
    path,
    name,
    files: [],
    children: [],
    count: 0,
    bytes: 0,
  });
  const root = folder("", "Root"),
    index = new Map<string, Folder>();
  for (const f of files) {
    let node = root;
    node.count++;
    node.bytes += f.bytes;
    for (const name of f.path.split("/").slice(0, -1)) {
      const path = node.path ? node.path + "/" + name : name;
      let child = index.get(path);
      if (!child) {
        child = folder(path, name);
        index.set(path, child);
        node.children.push(child);
      }
      node = child;
      node.count++;
      node.bytes += f.bytes;
    }
    node.files.push(f.path);
  }
  for (const node of [root, ...index.values()]) {
    node.children.sort((a, b) => (a.name < b.name ? -1 : 1));
    node.files.sort();
  }
  return root;
}
