import type { Graph } from "./build";
import type { Result } from "../semantic/model";

export type Component = {
  id: string;
  name: string;
  category: string;
  path: string;
  subtitle?: string;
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

const subtitles: Record<string, string> = {
  Frontend: "User interface",
  Backend: "Server logic",
  "API Layer": "Request routing",
  Database: "Models and persistence",
  Models: "Data structures",
  "External Services": "Integration adapters",
  "Shared Libraries": "Shared code",
  Configuration: "Project settings",
  Application: "Source modules",
  Tests: "Test suite",
  "API Clients": "Network requests",
};
function role(category: string, parts: string[], database: boolean) {
  if (category === "Tests") return "Tests";
  if (category === "API Routes") return "API Layer";
  if (category === "Database" || (category === "Models" && database)) return "Database";
  if (category === "Models") return "Models";
  if (category === "External Integrations") return "External Services";
  if (["Frontend", "Pages", "Hooks", "Components"].includes(category)) return "Frontend";
  if (["Backend", "Middleware", "Controllers"].includes(category)) return "Backend";
  if (category === "Shared Modules") return "Shared Libraries";
  const host = parts.findLast((p) =>
    /^(frontend|client-app|web|browser|backend|server)$/i.test(p),
  );
  if (host) return /^(backend|server)$/i.test(host) ? "Backend" : "Frontend";
  if (category === "Utilities") return "Shared Libraries";
  if (category === "Modules" || category === "Services") return "Application";
  return category;
}
function domain(raw: string) {
  const key = raw.replace(
    /(?:[._-]?(?:controllers?|services?|validators?|routes?|routers?|models?|handlers?))$/i,
    "",
  );
  if (
    !key ||
    /^(index|src|app|api|main|server|client|pages?|components?|lib|utils?|packages|apps|routes?|v\d+)$/i.test(
      key,
    )
  )
    return "";
  return /^auth$/i.test(key) ? "Authentication" : title(key);
}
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
    const kind =
      /^(?:(?:cloudinary|stripe|razorpay|twilio|nodemailer)$|@(?:aws-sdk|sendgrid)\/)/.test(pkg)
        ? "External Integrations"
        : /^(react|react-dom|vue|next\/navigation)$/.test(pkg)
          ? "Frontend"
          : /^(express|fastify|koa)$/.test(pkg)
            ? "Backend"
            : /^(mongoose|pg|@prisma\/client)$/.test(pkg)
              ? "Database"
              : pkg === "axios"
                ? "API Clients"
                : "";
    if (kind)
      hint(
        i.at.file,
        kind === "External Integrations" ? 8 : kind === "Database" ? 3 : 2,
        kind,
        "Imports " + pkg + " at line " + i.at.line,
      );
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

  const domains = new Set<string>();
  for (const n of g.nodes)
    if (n.kind === "API") {
      const file = n.at.path.split("/").at(-1)!;
      const key = domain(file.split(".")[0]!);
      if (key) domains.add(key);
    }
  const persistence = new Set(
    [...evidence].filter(([, h]) => h[1] === "Database").map(([id]) => id),
  );
  for (const n of g.nodes) if (n.kind === "Database") persistence.add(n.at.file);
  const dataFolders = new Set(
    g.nodes
      .filter((n) => persistence.has(n.at.file))
      .map((n) => n.at.path.split("/").slice(0, -1).join("/")),
  );
  // Only resolved file imports contribute routing evidence. Never infer a wire from a name.
  const owners = new Set<string>();
  for (const e of g.edges)
    if (e.type === "IMPORTS" && e.layer === "runtime") {
      const a = g.nodes[e.from]!,
        b = g.nodes[e.to]!;
      if (evidence.get(b.at.file)?.[1] === "API Routes") owners.add(a.at.file);
      if (
        (evidence.get(a.at.file)?.[1] === "Controllers" || /controllers?\//i.test(a.at.path)) &&
        /service[s]?[./]/i.test(b.at.path)
      )
        hint(b.at.file, 4, "Services", "Imported by handler " + a.at.path);
    }
  g.nodes.forEach((n, i) => {
    const parts = n.at.path.split("/"),
      filename = parts.pop()!;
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

    if (category === "Modules" && owners.has(n.at.file)) {
      category = "Backend";
      proof = "Imports a registered router";
    }
    if (
      category === "Services" &&
      !parts.some((p) => /^(web|frontend|browser|client-app)$/i.test(p)) &&
      evidence.get(n.at.file)?.[1] === "Services"
    ) {
      category = "Backend";
      proof += " · " + evidence.get(n.at.file)![2];
    }
    const dataModule =
      category === "Models" &&
      /^models?$/i.test(parts.at(-1) ?? "") &&
      dataFolders.has(parts.join("/"));
    if (dataModule) proof += " · model directory with database evidence";
    const layer = role(category, parts, persistence.has(n.at.file) || dataModule);
    const parent = (system[i] = add("system:" + layer, i, layer, layer, proof));
    groups[parent]!.subtitle = subtitles[layer];
    const routeFile = routers.get(n.at.file);
    const resource =
      resources.get(n.key) ?? (routeFile?.size === 1 ? [...routeFile][0] : undefined);
    const base = domain(filename.split(".")[0]!);
    const directory = parts
      .filter(
        (p) =>
          !/^(src|app|apps|packages|lib|dist|source|frontend|backend|server|web)$/i.test(p),
      )
      .at(-1);
    const router = category === "API Routes";
    const functional = ["Controllers", "Services", "Middleware", "Backend"].includes(category);
    const feature =
      functional &&
      (domains.has(base) || (!domains.size && /controller|service/i.test(n.at.path)))
        ? base
        : "";
    const moduleName = router
      ? (base || (resource && domain(resource)) || "Registered") + " API"
      : feature ||
        (directory ? title(directory) : category === "Modules" ? "Application" : category);
    const moduleId = (modules[i] = add(
      JSON.stringify([parent, moduleName]),
      i,
      moduleName,
      category,
      proof,
      parent,
    ));
    const mod = groups[moduleId]!;
    if (mod.category !== category) mod.category = layer;
    mod.subtitle = router ? "Route handlers" : mod.category;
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
  return { groups, system, modules };
}
