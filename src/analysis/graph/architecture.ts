import type { Graph } from "./build";
import type { Result } from "../semantic/model";

export type Component = {
  id: string;
  name: string;
  category: string;
  path: string;
  proof: string[];
  members: number[];
  parent?: string;
  files: number;
  endpoints: number;
};
export type Architecture = {
  groups: Record<string, Component>;
  system: string[];
  modules: string[];
};
const rules: [RegExp, string][] = [
  [/^(tests?|__tests__|specs?)$/i, "Tests"],
  [/^(pages?|views?|screens?)$/i, "Pages"],
  [/^(components?|ui|widgets?)$/i, "Components"],
  [/^hooks?$/i, "Hooks"],
  [/^(apis?[-_]?clients?|clients?|requests?)$/i, "API Clients"],
  [/^(routes?|routers?|api)$/i, "API Routes"],
  [/^controllers?$/i, "Controllers"],
  [/^middlewares?$/i, "Middleware"],
  [/^services?$/i, "Services"],
  [/^(db|database|prisma|migrations?)$/i, "Database"],
  [/^(models?|schemas?|entities)$/i, "Models"],
  [/^(utils?|helpers?|lib)$/i, "Utilities"],
  [/^(config|configuration)$/i, "Configuration"],
  [/^(integrations?|adapters?|providers?)$/i, "External Integrations"],
  [/^(shared|common|core|types)$/i, "Shared Modules"],
  [/^(frontend|client-app|web|browser)$/i, "Frontend"],
  [/^(backend|server)$/i, "Backend"],
];
export function title(text: string) {
  return text
    .replace(/[-_]+/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
export function classify(g: Graph, r?: Result): Architecture {
  const groups: Architecture["groups"] = {},
    system: string[] = [],
    modules: string[] = [];
  const evidence = new Map<string, [number, string, string]>();
  function hint(file: string, priority: number, category: string, proof: string) {
    if ((evidence.get(file)?.[0] ?? -1) < priority)
      evidence.set(file, [priority, category, proof]);
  }
  for (const s of r?.symbols ?? []) {
    if (s.roles.includes("Hook"))
      hint(s.at.file, 6, "Hooks", "Hook declaration at line " + s.at.line);
    if (s.roles.includes("React component"))
      hint(s.at.file, 5, "Components", "React component at line " + s.at.line);
  }
  for (const i of r?.imports ?? []) {
    const pkg = i.package ?? i.specifier;
    if (!pkg || i.status !== "external") continue;
    const kind = /^(react|react-dom|vue|next\/navigation)$/.test(pkg)
      ? "Frontend"
      : /^(express|fastify|koa)$/.test(pkg)
        ? "Backend"
        : /^(mongoose|pg|@prisma\/client)$/.test(pkg)
          ? "Database"
          : pkg === "axios"
            ? "API Clients"
            : "";
    if (kind) hint(i.at.file, 2, kind, "Imports " + pkg + " at line " + i.at.line);
  }
  const resources = new Map<string, string>(),
    routers = new Map<string, Set<string>>();
  for (const a of r?.routes ?? []) {
    hint(a.at.file, 10, "API Routes", a.framework + " route at line " + a.at.line);
    const resource = a.path
      ?.split("/")
      .find((part) => part && !/^(api|v\d+|:.*|\[.*)$/i.test(part));
    if (resource) {
      resources.set("api:" + a.id, resource);
      const set = routers.get(a.at.file) ?? new Set<string>();
      set.add(resource);
      routers.set(a.at.file, set);
    }
  }
  for (const e of g.edges) {
    const target = g.nodes[e.to]!,
      owner = g.nodes[e.from]!;
    if (e.type === "HANDLED_BY" && target.at.file !== owner.at.file)
      hint(target.at.file, 7, "Controllers", "Handler target at line " + target.at.line);
    if (e.type === "REQUESTS")
      hint(owner.at.file, 4, "API Clients", "Request at line " + e.sites[0]!.at.line);
  }
  const paths = new Map<string, Set<string>>(),
    ids = new Map<string, string>();
  function add(
    key: string,
    i: number,
    name: string,
    category: string,
    proof: string,
    parent?: string,
  ) {
    const id = ids.get(key) ?? (parent ? "m" : "s") + i;
    ids.set(key, id);
    const n = g.nodes[i]!;
    const c =
      groups[id] ??
      (groups[id] = {
        id,
        name,
        category,
        parent,
        members: [],
        files: 0,
        endpoints: 0,
        path: "",
        proof: [],
      });
    c.members.push(i);
    if (n.kind === "API") c.endpoints++;
    const set = paths.get(id) ?? new Set<string>();
    if (!set.has(n.at.path)) {
      set.add(n.at.path);
      paths.set(id, set);
      c.proof.push(n.at.path + " · " + proof);
    }
    return id;
  }
  const tests = new Set(g.nodes.filter((n) => n.kind === "Test").map((n) => n.at.file));
  const large = g.nodes.filter((n) => n.kind === "File").length > 24;
  g.nodes.forEach((n, i) => {
    const parts = n.at.path.split("/"),
      filename = parts.pop()!,
      dir = parts.join("/");
    const stem = filename
      .replace(/\.[^.]+$/, "")
      .split(/[.-]/)
      .at(-1)!
      .replace(/^.*?([A-Z][a-z]+)$/, "$1");
    const ui = /\.[jt]sx$/i.test(filename) && !routers.has(n.at.file);
    const clue = [...parts]
      .reverse()
      .concat(
        /^(route|router|model|service|page)$/i.test(stem) &&
          !/[A-Z].*(Controller|Service|Model)$/.test(filename)
          ? []
          : [stem],
      )
      .map((p) => [p, rules.find(([pattern]) => pattern.test(p))?.[1]])
      .find((a) => a[1] && !(ui && a[1] === "API Routes"));
    const ast = evidence.get(n.at.file);
    let category = clue?.[1] ?? "Modules",
      proof = clue ? "Path segment “" + clue[0] + "”" : "Grouped by source path";
    if (
      ast &&
      (!clue || ast[0] >= 7 || ["Frontend", "Backend", "Utilities"].includes(category))
    ) {
      category = ast[1];
      proof = ast[2];
    }
    if (ui && !clue && !ast && /^page\./.test(filename)) {
      category = "Pages";
      proof = "Page module " + filename;
    }
    if (n.kind === "API") {
      category = "API Routes";
      proof = "Route at line " + n.at.line;
    }
    if (n.kind === "Database") {
      category = "Database";
      proof = "Database operation at line " + n.at.line;
    }
    if (tests.has(n.at.file)) {
      category = "Tests";
      proof = "Test file classification";
    }
    const top = parts.find((p) => !["src", "apps", "packages", "app"].includes(p));
    const app = parts.find((p) => /^(frontend|backend|server|web)$/i.test(p));
    const generic = category === "Modules" && top ? title(top) : category;
    const client = ["Frontend", "Components", "Hooks", "Pages"].includes(category);
    const layer =
      large &&
      (client || (app === "frontend" && ["Services", "Shared Modules"].includes(category)))
        ? "Frontend"
        : large && app && category === "Configuration"
          ? title(app)
          : generic;
    const parent = (system[i] = add(
      "system:" + layer,
      i,
      layer,
      layer === generic ? category : layer,
      proof,
    ));
    const routeFile = routers.get(n.at.file);
    const resource =
      resources.get(n.key) ?? (routeFile?.size === 1 ? [...routeFile][0] : undefined);
    const router = filename.split(".")[0]!.replace(/Routes?$/i, "");
    const moduleName =
      category === "API Routes"
        ? resource
          ? title(resource)
          : title(router || "API") + " router"
        : !parts.length || /^(src|app)$/i.test(parts.at(-1)!)
          ? category
          : title(parts.at(-1)!);
    const next = category === "API Routes" && /^route\./.test(filename) && resource;
    modules[i] = add(
      JSON.stringify([
        parent,
        next ? dir.split("/" + resource)[0] : dir,
        category,
        category === "API Routes" ? filename : "",
        resource,
      ]),
      i,
      moduleName,
      category,
      proof,
      parent,
    );
  });
  for (const c of Object.values(groups)) {
    const set = paths.get(c.id)!;
    c.files = set.size;
    const files = [...set],
      first = files[0]!.split("/");
    while (
      first.length &&
      !files.every((p) => p === first.join("/") || p.startsWith(first.join("/") + "/"))
    )
      first.pop();
    c.path = first.join("/");
  }
  const seen = new Map<string, Component[]>();
  for (const c of Object.values(groups)) {
    if (!c.parent) continue;
    const key = c.name.toLowerCase();
    const entries = seen.get(key) ?? [];
    entries.push(c);
    seen.set(key, entries);
  }
  for (const same of seen.values())
    if (same.length > 1)
      for (const c of same) {
        const file = c.path.split("/").at(-1)?.split(".")[0];
        const detail =
          c.category === "API Routes" && file && file !== "route"
            ? file.replace(/Routes?$/i, "")
            : c.path
                .split("/")
                .filter((p) => p.toLowerCase() !== c.name.toLowerCase() && p !== "src")
                .at(-1);
        if (detail && detail.toLowerCase() !== c.name.toLowerCase())
          c.name += " · " + title(detail);
      }
  return { groups, system, modules };
}
