import {
  LayoutDashboard,
  Folders,
  Import,
  PanelsTopLeft,
  Network,
  CodeXml,
  Workflow,
  MessagesSquare,
  GitCompareArrows,
  FlaskConical,
  Gauge,
  Waypoints,
  BookOpen,
  ChartNoAxesColumn,
  Settings,
} from "lucide-react";
import { paperTrade } from "@/config/sample";

export const root = "/workspace";
export const globalPages = {
  dashboard: {
    label: "Dashboard",
    icon: LayoutDashboard,
    href: root,
    command: "Go to Dashboard",
  },
  repositories: {
    label: "Repositories",
    icon: Folders,
    href: root + "/repositories",
    command: "Open Repositories",
  },
  import: {
    label: "Import Repository",
    icon: Import,
    href: root + "/import",
    command: "Import Repository",
  },
  settings: {
    label: "Settings",
    icon: Settings,
    href: root + "/settings",
    command: "Open Settings",
  },
} as const;
export const groups = ["Explore", "Intelligence", "Insights"] as const;
export const views = [
  {
    id: "overview",
    group: "Explore",
    label: "Overview",
    icon: PanelsTopLeft,
    description: "Start with the bundled PaperTrade sample and choose a tool to explore.",
  },
  {
    id: "architecture",
    group: "Explore",
    label: "Architecture",
    icon: Network,
    description: "Explore the structure of a project and how its modules connect.",
    command: "Open Architecture Explorer",
  },
  {
    id: "code",
    group: "Explore",
    label: "Code Explorer",
    icon: CodeXml,
    description: "Read source and follow references to their definitions.",
  },
  {
    id: "dependencies",
    group: "Explore",
    label: "Dependencies",
    icon: Workflow,
    description: "Follow imports and calls between files and functions.",
    command: "Open Dependency Explorer",
  },
  {
    id: "assistant",
    group: "Intelligence",
    label: "AI Assistant",
    icon: MessagesSquare,
    description:
      "Ask questions about a public sample and review the source behind each answer.",
  },
  {
    id: "impact",
    group: "Intelligence",
    label: "Impact Analysis",
    icon: GitCompareArrows,
    description: "Trace which consumers might be affected by a change.",
  },
  {
    id: "tests",
    group: "Intelligence",
    label: "Test Intelligence",
    icon: FlaskConical,
    description: "Identify relevant tests and inspect why each one matters.",
  },
  {
    id: "quality",
    group: "Insights",
    label: "Code Quality",
    icon: Gauge,
    description: "Review branches, dependency cycles and maintenance issues.",
  },
  {
    id: "api",
    group: "Insights",
    label: "API Explorer",
    icon: Waypoints,
    description: "Follow a route from registration to its handler.",
  },
  {
    id: "documentation",
    group: "Insights",
    label: "Documentation",
    icon: BookOpen,
    description: "Review project documentation alongside its source.",
  },
  {
    id: "reports",
    group: "Insights",
    label: "Reports",
    icon: ChartNoAxesColumn,
    description: "Collect evidence about a revision and export a review.",
  },
] as const;
export type View = (typeof views)[number];
export type ViewId = View["id"];
export function demoHref(id: ViewId = "overview") {
  return root + "/" + paperTrade.id + "/" + id;
}
export function findView(id: string) {
  return views.find((view) => view.id === id);
}
export type RepositoryContext =
  | { status: "none" | "loading" | "error" | "unavailable" }
  | { status: "demo"; repository: typeof paperTrade };
export function resolveRepository(id?: string): RepositoryContext {
  if (!id) return { status: "none" };
  return id === paperTrade.id
    ? { status: "demo", repository: paperTrade }
    : { status: "unavailable" };
}
export function workspaceLocation(pathname: string) {
  const path = pathname.replace(/\/$/, "");
  const page = Object.values(globalPages).find((p) => p.href === path);
  const segments = path.split("/");
  const view =
    path.startsWith(root + "/") && segments.length === 4 ? findView(segments[3]!) : undefined;
  const context = resolveRepository(view ? segments[2] : undefined);
  const demo = context.status === "demo";
  const title =
    page?.label ??
    (demo
      ? view!.label
      : context.status === "unavailable"
        ? "Repository unavailable"
        : "Page not found");
  const crumbs = [{ label: "Workspace", href: root }];
  if (demo) crumbs.push({ label: context.repository.name, href: demoHref() });
  crumbs.push({ label: title, href: path });
  return { context, crumbs, active: page?.href ?? (demo ? path : null) };
}
