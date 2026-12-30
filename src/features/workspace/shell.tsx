"use client";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { ArrowUp, PanelLeft, House, SunMoon, Keyboard } from "lucide-react";
import { CommandPalette, Sheet, type PaletteItem } from "@/components/ui/interactive";
import { Shortcut } from "@/components/ui/display";

import { workspaceLocation, views, globalPages, type View } from "./routes";
import { phone, toggleCollapsed, useCollapsed, workspaceShortcut } from "./preferences";
import { WorkspaceSidebar, WorkspaceHeader } from "./navigation";
import { HelpDialog, Modifier, RepositoryPrompt } from "./controls";

import { RegisterTools, type LocalTools } from "./session";
import { useOptions } from "./options";
type Overlay = "palette" | "help" | "drawer" | View | null;

export default function WorkspaceShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const location = workspaceLocation(path);

  const { resolvedTheme, setTheme } = useTheme();
  const options = useOptions();
  const collapsed = useCollapsed();
  const [overlay, setOverlay] = useState<Overlay>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const content = useRef<HTMLElement>(null);
  const lastPath = useRef(path);
  function open(next: Overlay) {
    const active = document.activeElement;
    if (active instanceof HTMLElement && !active.closest("[role=dialog],[role=menu]"))
      previousFocus.current = active;
    setOverlay(next);
  }
  function restore(event: Event) {
    event.preventDefault();
    requestAnimationFrame(() => {
      if (document.querySelector("[role=dialog]")) return;
      const target = previousFocus.current;
      if (target?.isConnected && target.getClientRects().length)
        target.focus({ preventScroll: true });
      else content.current?.focus({ preventScroll: true });
    });
  }
  // Landing links request a public tool only. Selection stays inside the workspace.
  useEffect(() => {
    if (path !== globalPages.repositories.href && path !== globalPages.dashboard.href) return;
    const frame = requestAnimationFrame(() => {
      const target =
        path === globalPages.dashboard.href
          ? window.location.hash === "#shortcuts"
            ? "help"
            : undefined
          : views.find((view) => window.location.hash === "#tool-" + view.id);
      if (!target) return;
      history.replaceState(history.state, "", path + window.location.search);
      open(target);
    });
    return () => cancelAnimationFrame(frame);
  }, [path]);
  const close = () => setOverlay(null);
  const help = () => open("help");
  const toggle = useCallback(() => {
    if (window.matchMedia(phone).matches) open("drawer");
    else {
      const fromButton = document.activeElement?.matches(".ws-collapse,.ws-expand");
      toggleCollapsed();
      if (fromButton)
        requestAnimationFrame(() =>
          document
            .querySelector<HTMLElement>(".ws-collapse,.ws-expand")
            ?.focus({ preventScroll: true }),
        );
    }
  }, []);
  useEffect(() => {
    const media = window.matchMedia(phone);
    const dismiss = () => setOverlay(null);
    const shortcuts = (event: KeyboardEvent) => {
      const target = event.target;
      if (document.querySelector("[role=dialog],[role=menu]")) return;
      const editing =
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          !!target.closest(
            "input,textarea,select,[role=textbox],[role=combobox],[role=searchbox],[data-editor],.monaco-editor",
          ));
      const shortcut = workspaceShortcut(event, editing);
      if (!shortcut) return;
      event.preventDefault();
      if (shortcut === "sidebar") toggle();
      else open(shortcut);
    };
    document.addEventListener("keydown", shortcuts);
    window.addEventListener("popstate", dismiss);
    media.addEventListener("change", dismiss);
    return () => {
      document.removeEventListener("keydown", shortcuts);
      window.removeEventListener("popstate", dismiss);
      media.removeEventListener("change", dismiss);
    };
  }, [toggle]);
  useEffect(() => {
    content.current?.scrollTo(0, 0);
    if (lastPath.current !== path && document.activeElement === document.body)
      content.current?.focus({ preventScroll: true });
    lastPath.current = path;
  }, [path]);
  const [local, register] = useState<LocalTools>();
  const controls = { local, location, toggle, help, collapsed };
  const items: PaletteItem[] = [
    ...Object.values(globalPages).map(({ command, href, icon: Icon }) => ({
      label: command,
      icon: <Icon size={16} />,
      group: "Workspace",
      action: () => (local && href === path ? local.leave() : router.push(href)),
    })),

    ...views
      .filter((v) => !local || local.available.includes(v.id))
      .map((view) => ({
        group: view.group,
        label: "command" in view ? view.command : "Open " + view.label,
        keywords: [view.label],
        icon: <view.icon size={16} />,
        action: () => (local ? local.open(view.id) : open(view)),
      })),
    {
      label: "Toggle Sidebar",
      group: "Preferences",
      icon: <PanelLeft size={16} />,
      hint: <Modifier letter="B" />,
      action: toggle,
    },
    {
      label: "Switch Theme",
      group: "Preferences",
      icon: <SunMoon size={16} />,
      action: () => setTheme(resolvedTheme === "dark" ? "light" : "dark"),
    },
    {
      label: "Keyboard shortcuts",
      group: "Preferences",
      icon: <Keyboard size={16} />,
      hint: <Shortcut>?</Shortcut>,
      action: help,
    },
    {
      label: "Return to Landing Page",
      group: "Navigation",
      icon: <House size={16} />,
      action: () => router.push("/"),
    },
  ];
  return (
    <div
      className="ws-shell"
      data-reduce={options.reduce}
      data-dense={options.dense}
      data-collapsed={collapsed}
    >
      <a className="ws-skip" href="#workspace-content">
        Skip to content
      </a>
      <WorkspaceSidebar {...controls} close={close} choose={open} />
      <div className="ws-center">
        <WorkspaceHeader {...controls} palette={() => open("palette")} />
        <main id="workspace-content" ref={content} tabIndex={-1}>
          <RegisterTools.Provider value={register}>{children}</RegisterTools.Provider>
        </main>
        <BackToTop />
      </div>
      <Sheet
        open={overlay === "drawer"}
        onOpenChange={close}
        className="ws-drawer"
        onCloseAutoFocus={restore}
        title="Navigation"
        description="Choose a workspace destination."
      >
        <WorkspaceSidebar {...controls} collapsed={false} mobile close={close} choose={open} />
      </Sheet>
      <CommandPalette
        className="ws-dialog ws-palette"
        open={overlay === "palette"}
        onOpenChange={close}
        onCloseAutoFocus={restore}
        title="Command palette"
        label="Workspace commands"
        placeholder="Search commands…"
        empty="No commands found. Try “dashboard” or “theme”."
        description={
          local
            ? "Jump to a tool or change a preference."
            : "Repository tools will ask you to select a repository."
        }
        items={items}
      />
      <HelpDialog open={overlay === "help"} close={close} restore={restore} />
      <RepositoryPrompt
        view={typeof overlay === "object" && overlay ? overlay : undefined}
        close={close}
        restore={restore}
      />
    </div>
  );
}

function BackToTop() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const area = document.getElementById("workspace-content");
    if (!area) return;
    const update = () => setVisible(area.scrollTop > Math.max(area.clientHeight * 0.65, 260));
    area.addEventListener("scroll", update, { passive: true });
    update();
    return () => area.removeEventListener("scroll", update);
  }, []);
  if (!visible) return null;
  return (
    <button
      type="button"
      className="ws-top"
      title="Back to top"
      aria-label="Back to top"
      onClick={() => {
        const area = document.getElementById("workspace-content");
        area?.scrollTo(0, 0);
        area?.focus({ preventScroll: true });
      }}
    >
      <ArrowUp size={19} aria-hidden />
    </button>
  );
}
