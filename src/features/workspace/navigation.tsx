"use client";
import { Avatar, useAccount } from "@/features/account";
import Link from "next/link";
import {
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Menu,
  Keyboard,
  CircleHelp,
  LockKeyhole,
  type LucideIcon,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { BranchBadge } from "@/components/ui/developer";
import { Tooltip } from "@/components/ui/interactive";
import {
  demoHref,
  globalPages,
  groups,
  views,
  type View,
  type workspaceLocation,
} from "./routes";
import { RepositorySelector, GuestProfile, Modifier } from "./controls";

type Controls = {
  location: ReturnType<typeof workspaceLocation>;
  collapsed: boolean;
  toggle: () => void;
  help: () => void;
};
type SidebarProps = Controls & {
  close: () => void;
  choose: (view: View) => void;
  mobile?: boolean;
};

function NavigationItem({
  icon: Icon,
  label,
  href,
  active,
  collapsed,
  action,
}: {
  icon: LucideIcon;
  label: string;
  href?: string;
  active?: boolean;
  collapsed: boolean;
  action: () => void;
}) {
  const body = (
    <>
      <Icon size={16} />
      <span className="ws-label">{label}</span>
    </>
  );
  const element = href ? (
    <Link
      className="nav-item sidebar-item"
      aria-current={active ? "page" : undefined}
      aria-label={label}
      href={href}
      onClick={action}
    >
      {body}
    </Link>
  ) : (
    <button
      className="nav-item sidebar-item"
      aria-label={label}
      aria-haspopup="dialog"
      onClick={action}
    >
      {body}
    </button>
  );
  return collapsed ? <Tooltip trigger={element} text={label} /> : element;
}
export function WorkspaceSidebar({
  location,
  collapsed,
  toggle,
  close,
  choose,
  help,
  mobile,
}: SidebarProps) {
  const { name } = useAccount();
  const { active, context } = location;
  const selected = context.status === "demo";
  const globalItem = (item: (typeof globalPages)[keyof typeof globalPages]) => (
    <NavigationItem
      key={item.href}
      {...item}
      active={active === item.href}
      collapsed={collapsed}
      action={close}
    />
  );
  return (
    <aside className="ws-side" data-rail={collapsed} aria-label="Workspace sidebar">
      <div className="ws-brand">
        <Link aria-label="TechGitEasy home" href="/" onClick={close}>
          <Logo variant={collapsed ? "mark" : "horizontal"} />
        </Link>
        {!mobile && !collapsed && (
          <Button
            className="ws-collapse"
            aria-keyshortcuts="Control+b Meta+b"
            variant="ghost"
            iconOnly
            aria-label="Collapse sidebar"
            onClick={toggle}
          >
            <PanelLeftClose size={17} />
          </Button>
        )}
      </div>
      <RepositorySelector context={context} close={close} />
      <nav className="ws-nav" aria-label="Workspace navigation">
        <div role="group" aria-label="Workspace">
          <div className="ws-group-title">Workspace</div>
          {[globalPages.dashboard, globalPages.repositories, globalPages.import].map(
            globalItem,
          )}
        </div>
        {groups.map((group) => (
          <div key={group} role="group" aria-label={group} data-needs-repo={!selected}>
            <div className="ws-group-title">
              {group}
              {!selected && (
                <LockKeyhole size={11} aria-label="Select a repository to use these tools" />
              )}
            </div>
            {views
              .filter((view) => view.group === group)
              .map((view) => (
                <NavigationItem
                  key={view.id}
                  label={view.label}
                  icon={view.icon}
                  href={selected ? demoHref(view.id) : undefined}
                  active={active === demoHref(view.id)}
                  collapsed={collapsed}
                  action={selected ? close : () => choose(view)}
                />
              ))}
          </div>
        ))}
      </nav>
      <div className="ws-bottom">
        {globalItem(globalPages.settings)}
        <NavigationItem label="Help" icon={CircleHelp} collapsed={collapsed} action={help} />
        <div className="ws-guest" title={name}>
          <span className="ws-avatar">
            <Avatar size={23} />
          </span>
          <span className="ws-label truncate">{name}</span>
          {mobile && <ThemeToggle />}
        </div>
      </div>
    </aside>
  );
}

export function WorkspaceHeader({
  location,
  collapsed,
  toggle,
  help,
  palette,
}: { palette: () => void } & Controls) {
  const { context, crumbs } = location;
  return (
    <header className="ws-bar">
      <Button
        iconOnly
        variant="ghost"
        className="ws-open"
        onClick={toggle}
        aria-label="Open navigation"
      >
        <Menu size={19} />
      </Button>
      {collapsed && (
        <Button
          iconOnly
          variant="ghost"
          className="ws-expand"
          aria-keyshortcuts="Control+b Meta+b"
          aria-label="Expand sidebar"
          onClick={toggle}
        >
          <PanelLeftOpen size={17} />
        </Button>
      )}
      <nav aria-label="Breadcrumb">
        <ol>
          {crumbs.map(({ label, href }, i) => (
            <li key={i}>
              {i > 0 && <ChevronRight size={13} />}
              {i === crumbs.length - 1 ? (
                <span aria-current="page">{label}</span>
              ) : (
                <Link href={href}>{label}</Link>
              )}
            </li>
          ))}
        </ol>
      </nav>
      <button
        className="ws-search"
        onClick={palette}
        aria-label="Open command palette"
        aria-keyshortcuts="Control+k Meta+k"
      >
        <Search size={15} />
        <span>Search commands</span>
        <Modifier letter="K" />
      </button>
      <div className="ws-actions">
        {context.status === "demo" && <BranchBadge name={context.repository.branch} />}
        <ThemeToggle />
        <Button
          variant="ghost"
          iconOnly
          aria-label="Keyboard shortcuts"
          title="Keyboard shortcuts (?)"
          onClick={help}
        >
          <Keyboard size={18} />
        </Button>
        <GuestProfile help={help} />
      </div>
    </header>
  );
}
