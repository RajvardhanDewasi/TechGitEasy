import { appConfig } from "@/config/app";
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
const flags = appConfig.features;
const registry = [
  {
    id: "overview",
    group: "Explore",
    label: "Overview",
    icon: PanelsTopLeft,
    description: "Review the repository structure, technologies and analysis status.",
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
    label: "Repository assistant",
    icon: MessagesSquare,
    description: "Find local source evidence and follow dependencies.",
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
    group: "Explore",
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
export const views = registry.filter(({ id }) =>
  id === "quality"
    ? flags.codeQuality
    : id === "documentation"
      ? flags.documentation
      : id === "reports"
        ? flags.reports
        : id === "api"
          ? flags.apiExplorer
          : true,
);
export const groups = Array.from(new Set(views.map((v) => v.group)));
export type View = (typeof views)[number];
export type ViewId = View["id"];
export function findView(id: string) {
  return views.find((view) => view.id === id);
}
export type RepositoryContext = { status: "none" | "loading" | "error" | "unavailable" };
export function resolveRepository(id?: string): RepositoryContext {
  return { status: id ? "unavailable" : "none" };
}
export function workspaceLocation(pathname: string) {
  const path = pathname.replace(/\/$/, "");
  const page = Object.values(globalPages).find((p) => p.href === path);
  const segments = path.split("/");
  const view =
    path.startsWith(root + "/") && segments.length === 4 ? findView(segments[3]!) : undefined;
  const context = resolveRepository(view ? segments[2] : undefined);
  const title = page?.label ?? (view ? "Repository unavailable" : "Page not found");
  const crumbs = [{ label: "Workspace", href: root }];
  crumbs.push({ label: title, href: path });
  return { context, crumbs, active: page?.href ?? null };
}
