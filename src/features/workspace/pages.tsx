import type { ReactNode } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  FolderGit2,
  FileArchive,
  MonitorCog,
  Terminal,
  BookOpen,
  Plus,
  type LucideIcon,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { BranchBadge } from "@/components/ui/developer";
import { Badge } from "@/components/ui/display";
import { paperTrade } from "@/config/sample";
import { demoHref, globalPages } from "./routes";
import { Shortcuts } from "./controls";

export function PageHeader({
  page,
  description,
  children,
}: {
  page: { label: string; icon: LucideIcon };
  description: string;
  children?: ReactNode;
}) {
  const Icon = page.icon;
  return (
    <div className="ws-page-heading">
      <div>
        <h1>
          <Icon size={23} />
          {page.label}
        </h1>
        <p>{description}</p>
      </div>
      {children}
    </div>
  );
}
function ImportLink() {
  return (
    <Link href={globalPages.import.href} className="button ws-outline" data-variant="outline">
      <Plus size={16} />
      Import Repository
    </Link>
  );
}
export function DemoLink() {
  return (
    <Link href={demoHref()} className="button" data-variant="primary">
      Open demo repository <ArrowRight size={16} />
    </Link>
  );
}

// A small layered repository mark. Decorative only, independent of graph data.
function SampleArt() {
  return (
    <svg
      className="ws-art"
      viewBox="0 0 420 224"
      aria-hidden
      fill="none"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <g stroke="var(--input)" opacity=".65">
        <path d="M0 110H76L135 76H194M24 159H86L142 127H189M91 30L145 61H216M257 101H331L377 75H420M290 143H364L407 168H420M222 167H313L368 199H420" />
        <path
          strokeDasharray="3 5"
          d="M36 202L142 141M249 49L313 12M254 65L340 15M118 187L189 146"
        />
      </g>
      <g stroke="var(--primary)" strokeWidth="1.4">
        <path d="M48 136H83L141 102H169M271 120H354L398 95H420" />
        {[
          [48, 136],
          [135, 76],
          [354, 120],
          [91, 30],
          [313, 167],
          [407, 168],
          [377, 75],
          [86, 159],
        ].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="3.3" fill="var(--surface)" />
        ))}
      </g>
      {[54, 27, 0].map((dy, i) => (
        <g
          key={dy}
          transform={`translate(0 ${dy})`}
          stroke={i === 2 ? "var(--primary)" : "var(--input)"}
          strokeWidth="1.3"
        >
          <path d="M126 83v7q0 4 6 7l77 42q7 4 14 0l77-42q6-3 6-7v-7" fill="var(--muted)" />
          <path
            d="M132 77l77-42q7-4 14 0l77 42q12 6 0 12l-77 42q-7 4-14 0l-77-42q-12-6 0-12Z"
            fill={i === 2 ? "var(--chip)" : "var(--elevated)"}
          />
          <path d="M147 101l12 6m5 3 3 2" stroke="var(--primary)" strokeWidth="2" />
        </g>
      ))}
      <g transform="matrix(1 .55 -1 .55 216 83)" stroke="var(--primary)" strokeWidth="3.3">
        <path d="M-15-13v27M-15 9C-15-1 15 9 15-14" />
        <circle cx="-15" cy="-18" r="5" />
        <circle cx="-15" cy="19" r="5" />
        <circle cx="15" cy="-19" r="5" />
      </g>
    </svg>
  );
}
export function ResourceRow({
  href,
  icon: Icon,
  label,
  detail,
}: {
  href: string;
  icon: LucideIcon;
  label: string;
  detail?: string;
}) {
  return (
    <Link className="ws-resource" href={href}>
      <Icon size={17} />
      <span>
        {label}
        {detail && <small>{detail}</small>}
      </span>
      {href.startsWith("/workspace") ? <ChevronRight size={15} /> : <ArrowUpRight size={15} />}
    </Link>
  );
}
export function Dashboard() {
  return (
    <div className="ws-page">
      <PageHeader
        page={globalPages.dashboard}
        description="Choose a repository to start exploring your codebase."
      >
        <ImportLink />
      </PageHeader>
      <section className="ws-sample">
        <div>
          <div className="ws-eyebrow">
            <FolderGit2 size={15} />
            Demo repository
          </div>
          <h2>
            {paperTrade.name} <BranchBadge name={paperTrade.branch} />
          </h2>
          <p>
            Explore a TypeScript trading app. Follow a portfolio calculation from a function to
            its API and tests.
          </p>
          <DemoLink />
        </div>
        <SampleArt />
      </section>
      <div className="ws-columns">
        <section>
          <h2>Quick access</h2>
          <ResourceRow {...globalPages.repositories} />
          <ResourceRow label="Worker sandbox" icon={Terminal} href="/sandbox" />
          <ResourceRow label="Interactive demo" icon={BookOpen} href="/#demo" />
          <ResourceRow
            label="Appearance settings"
            icon={MonitorCog}
            href={globalPages.settings.href}
          />
        </section>
        <section>
          <h2>Keyboard shortcuts</h2>
          <Shortcuts />
        </section>
      </div>
    </div>
  );
}
export function Repositories() {
  return (
    <div className="ws-page">
      <PageHeader
        page={globalPages.repositories}
        description="Choose an available repository for this workspace."
      >
        <ImportLink />
      </PageHeader>
      <section className="ws-section">
        <h2>Available in Guest Mode</h2>
        <Link className="ws-pick" href={demoHref()}>
          <FolderGit2 size={18} />
          {paperTrade.name}
          <Badge tone="success">Demo</Badge>
          <BranchBadge name={paperTrade.branch} />
          <ChevronRight size={16} />
        </Link>
        <p className="ws-note">
          The sample is bundled with TechGitEasy. Importing and saving your own repositories is
          planned.
        </p>
      </section>
    </div>
  );
}
export function ImportPage() {
  return (
    <div className="ws-page">
      <PageHeader page={globalPages.import} description="Add a project to your workspace." />
      <div className="ws-empty">
        <FileArchive size={26} />
        <h2>Repository import is planned</h2>
        <p>
          Local ZIP files and public GitHub repositories will be supported in a later release.
          You can explore the bundled example now.
        </p>
        <DemoLink />
      </div>
    </div>
  );
}
export function SettingsPage() {
  return (
    <div className="ws-page">
      <PageHeader
        page={globalPages.settings}
        description="Personalize this browser’s workspace."
      />
      <div className="ws-setting">
        <div>
          <h2>Appearance</h2>
          <p>Choose dark, light or follow your device.</p>
        </div>
        <ThemeToggle />
      </div>
      <div className="ws-setting">
        <div>
          <h2>Sidebar</h2>
          <p>
            Use the sidebar toggle to change its width. Your choice is saved in this browser.
          </p>
        </div>
      </div>
      <div className="ws-setting">
        <div>
          <h2>Guest Mode</h2>
          <p>
            Only interface preferences are saved. The bundled sample requires no sign-in or
            external AI service.
          </p>
        </div>
      </div>
    </div>
  );
}
