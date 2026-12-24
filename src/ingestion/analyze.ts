import { tree, type scan } from "./scan";
const groups = {
  Frontend: "react:React next:Next.js vue:Vue @angular/core:Angular svelte:Svelte vite:Vite",
  Backend: "express:Express.js @nestjs/core:NestJS fastify:Fastify",
  Database:
    "prisma:Prisma @prisma/client:Prisma mongoose:Mongoose pg:PostgreSQL-client postgres:PostgreSQL-client mongodb:MongoDB-client drizzle-orm:Drizzle-ORM",
  Styling: "tailwindcss:Tailwind-CSS sass:Sass styled-components:Styled-Components",
  State: "redux:Redux @reduxjs/toolkit:Redux zustand:Zustand",
  Testing:
    "jest:Jest vitest:Vitest @playwright/test:Playwright playwright:Playwright cypress:Cypress",
  Tools: "typescript:TypeScript eslint:ESLint prettier:Prettier docker:Docker node:Node.js",
};
const lookup = new Map(
  Object.entries(groups).flatMap(([group, s]) =>
    s.split(" ").map((pair) => {
      const [key, name] = pair.split(":");
      return [key!, { group, name: name!.replaceAll("-", " ") }] as const;
    }),
  ),
);
export type Origin =
  | { source: "ZIP"; name: string }
  | {
      source: "GitHub";
      name: string;
      url: string;
      owner: string;
      branch: string;
      commit: string;
    };
export const version = "import-1";
export function analyze(
  result: Awaited<ReturnType<typeof scan>>,
  origin: Origin,
  start: number,
  stage: (s: string) => void,
) {
  const { files, skips, manifest, bytes } = result;
  stage("Detecting languages");
  const totals = new Map<
    string,
    { language: string; count: number; bytes: number; lines: number }
  >();
  const directories = new Set<string>();
  for (const file of files) {
    const { language, path } = file;
    const t = totals.get(language) ?? { language, count: 0, bytes: 0, lines: 0 };
    t.count++;
    t.lines += file.lines;
    t.bytes += file.bytes;
    totals.set(language, t);
    const parts = path.split("/");
    while (parts.length > 1) {
      parts.pop();
      directories.add(parts.join("/"));
    }
  }
  const languages = [...totals.values()]
    .sort((a, b) => b.bytes - a.bytes)
    .map((t) => ({ ...t, percent: bytes ? (100 * t.bytes) / bytes : 0 }));
  stage("Detecting frameworks");
  const technologies: {
      name: string;
      group: string;
      path: string;
      method: string;
      version: string;
    }[] = [],
    packages: { name: string; path: string; method: string; version: string }[] = [],
    warnings: string[] = [];
  for (const { name, path, code } of files) {
    function detect(key: string, method = "Filename", version = "") {
      const item = lookup.get(key);
      if (item) technologies.push({ ...item, path, method, version });
    }
    if (name === "package.json") {
      try {
        const data: unknown = JSON.parse(code);
        if (!data || typeof data !== "object" || Array.isArray(data)) throw Error();
        if (
          "engines" in data &&
          data.engines &&
          typeof data.engines === "object" &&
          "node" in data.engines
        )
          detect(
            "node",
            "engines.node",
            typeof data.engines.node === "string" ? data.engines.node : "",
          );
        for (const method of ["dependencies", "devDependencies"]) {
          const section: unknown = Reflect.get(data, method);
          if (section && typeof section === "object" && !Array.isArray(section))
            for (const [key, value] of Object.entries(section)) {
              if (typeof value !== "string") continue;
              if (packages.length >= 10000) throw Error();
              const version = /^[\w.~^* +|<>=-]{1,80}$/.test(value) ? value : "custom";
              packages.push({ name: key.slice(0, 160), method, path, version });
              detect(key, method, version);
            }
        }
      } catch {
        warnings.push("Invalid or excessive manifest entries in " + path);
      }
    }
    if (name === "schema.prisma") detect("prisma");
    if (name === "tsconfig.json") detect("typescript");
    if (/^dockerfile$|^(docker-)?compose\.ya?ml$/i.test(name)) detect("docker");
    if (name === "angular.json") detect("@angular/core");
    const config =
      /^(vite|vitest|next|svelte|tailwind|tailwindcss|eslint|jest|playwright|cypress|prettier)\.config\./.exec(
        name,
      )?.[1];
    if (config) detect(config === "tailwind" ? "tailwindcss" : config);
  }
  stage("Calculating statistics");
  const partial = skips.some((s) => s.reason === "Retrieval failed");
  if (partial) warnings.push("Partial retrieval. Use ZIP for a complete copy.");
  const source = files.filter((f) => ["Source", "Test"].includes(f.kind));
  const categories = Object.fromEntries(
    ["Source", "Config", "Test", "Documentation", "Styles", "Text"].map((k) => [
      k,
      files.filter((f) => f.kind === k).length,
    ]),
  );
  const snapshot = origin.source === "GitHub" ? origin.commit + "-" + manifest : manifest;
  const repo =
    origin.source === "GitHub"
      ? "gh-" + origin.owner.toLowerCase() + "/" + origin.name.toLowerCase()
      : "zip-" + origin.name;
  const root = tree(files);
  const meta = {
    repo,
    snapshot,
    manifest,
    origin,
    version,
    partial,
    skips,
    bytes,
    languages,
    technologies,
    packages,
    warnings,
    categories,
    accepted: files.length,
    directories: directories.size,
    lines: source.reduce((n, f) => n + f.lines, 0),
    largest: source
      .sort((a, b) => b.bytes - a.bytes)
      .slice(0, 5)
      .map((f) => ({ path: f.path, bytes: f.bytes })),
    time: Date.now(),
    duration: Math.round(performance.now() - start),
  };
  return { meta, root, files: files.map((f) => ({ ...f, repo, snapshot })) };
}
export type Project = ReturnType<typeof analyze>;
export type Meta = Project["meta"];
