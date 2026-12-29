"use client";

import { Session } from "./session";
import { device } from "./device";
import type { Imported } from "@/storage/local";
import { useContext, useEffect, useState, useSyncExternalStore } from "react";
import { DropdownMenu as Menu } from "radix-ui";
import {
  ChevronsUpDown,
  FolderGit2,
  Folders,
  Import,
  MonitorCog,
  Keyboard,
  House,
} from "lucide-react";
import { Avatar, useAccount } from "@/features/account";
import Link from "next/link";

import { Shortcut } from "@/components/ui/display";

import { Dialog } from "@/components/ui/interactive";
import { globalPages, type View } from "./routes";

const subscribe = () => () => {};
export function Modifier({ letter }: { letter: string }) {
  const mac = useSyncExternalStore(
    subscribe,
    () => /Mac|iPhone|iPad/.test(navigator.platform),
    () => false,
  );
  return (
    <Shortcut>
      {mac ? "⌘" : "Ctrl"} {letter}
    </Shortcut>
  );
}
export function Shortcuts() {
  return (
    <dl className="ws-keys">
      {[
        ["Open command palette", "K"],
        ["Toggle sidebar", "B"],
        ["Keyboard shortcuts", "?"],
        ["Dismiss overlay", "Esc"],
      ].map(([name, key]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>
            {key === "K" || key === "B" ? (
              <Modifier letter={key} />
            ) : (
              <Shortcut>{key}</Shortcut>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
export function HelpDialog({
  open,
  close,
  restore,
}: {
  open: boolean;
  close: () => void;
  restore: (event: Event) => void;
}) {
  return (
    <Dialog
      title="Keyboard shortcuts"
      description="Workspace shortcuts pause while you type."
      open={open}
      onOpenChange={close}
      onCloseAutoFocus={restore}
      className="ws-dialog"
    >
      <Shortcuts />
      <div className="help-topics">
        {[
          [
            "Getting started",
            "Import a public GitHub repository or upload a ZIP. Save locally to reopen it from the repository selector.",
          ],
          [
            "Imports and privacy",
            "GitHub files are retrieved directly. ZIP files are extracted locally. Saving a copy is optional.",
          ],
          [
            "Architecture",
            "Choose a view and search for a node. Select it to inspect callers. List view provides keyboard-accessible evidence. Dashed lines indicate inferences.",
          ],
          [
            "Code Explorer",
            "Open a file, select a symbol or enter a line number and press Enter. Use arrows on panel dividers to resize. Tab leaves the read-only editor.",
          ],
          [
            "Impact and tests",
            "Analyze a symbol or compare two snapshots. Follow paths to their evidence and verify by running your suite separately.",
          ],
          [
            "Analysis limits",
            "Static graphs can miss dynamic references. The assistant searches local source only. No imported code is executed.",
          ],
        ].map(([label, body]) => (
          <details key={label}>
            <summary>{label}</summary>
            <p>{body}</p>
          </details>
        ))}
      </div>
      <p className="ws-note">
        In the command palette, use ↑ and ↓ to move and Enter to choose a command.
      </p>
    </Dialog>
  );
}
function SavedChoices({
  view,
  close,
  menu = false,
}: {
  view?: View;
  close: () => void;
  menu?: boolean;
}) {
  const { scope } = useAccount();
  const { pick } = useContext(Session);
  const [rows, setRows] = useState<Imported[]>([]);
  useEffect(() => {
    let active = true;
    void device(scope)
      .then((db) => db.listImports())
      .then((list) => {
        if (active)
          setRows(
            list
              .filter((r) => r.history.length)
              .sort((a, b) => b.lastOpenedAt - a.lastOpenedAt)
              .slice(0, 6),
          );
      })
      .catch(() => {
        /* The full catalog shows storage errors. */
      });
    return () => {
      active = false;
    };
  }, [scope]);
  return rows.map((row, i) => {
    const head = row.history[0];
    if (!head) return null;
    const link = (
      <Link
        className={menu ? undefined : "ws-pick"}
        key={row.repo}
        href={globalPages.repositories.href}
        onNavigate={() => {
          pick({
            scope,
            name: row.name,
            repo: row.repo,
            snapshot: head.snapshot,
            tool: view?.id,
          });
          close();
        }}
      >
        <FolderGit2 size={17} />
        <span className="truncate">
          {row.name}
          <small>
            {" "}
            · {head.origin.source} · Local
            {i === 0 && row.lastOpenedAt > 0 ? " · Most recent" : ""}
          </small>
        </span>
      </Link>
    );
    return menu ? (
      <Menu.Item key={row.repo} asChild>
        {link}
      </Menu.Item>
    ) : (
      link
    );
  });
}
type SelectorProps = {
  local?: import("./session").LocalTools;
  active?: string | null;

  close: () => void;
};
export function RepositorySelector({ close, local, active }: SelectorProps) {
  return (
    <Menu.Root>
      <Menu.Trigger
        className="ws-selector"
        aria-label={local ? "Change repository, " + local.name : "Select repository"}
        title={local?.name ?? "Select Repository"}
      >
        <FolderGit2 size={17} />
        <span className="ws-label truncate">{local?.name ?? "Select Repository"}</span>

        <ChevronsUpDown className="ws-label" size={14} />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          className="floating menu-list ws-menu"
          sideOffset={7}
          align="start"
          collisionPadding={12}
        >
          <Menu.Label>Repository context</Menu.Label>
          <SavedChoices menu close={close} />

          <Menu.Separator />
          <Menu.Item
            asChild
            onSelect={() => {
              close();
              if (active === globalPages.repositories.href) local?.leave();
            }}
          >
            <Link href={globalPages.repositories.href}>
              <Folders size={16} />
              Manage repositories
            </Link>
          </Menu.Item>
          <Menu.Item
            asChild
            onSelect={() => {
              close();
              if (active === globalPages.import.href) local?.leave();
            }}
          >
            <Link href={globalPages.import.href}>
              <Import size={16} />
              Import Repository
            </Link>
          </Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
export function RepositoryPrompt({
  view,
  close,
  restore,
}: {
  view?: View;
  close: () => void;
  restore: (event: Event) => void;
}) {
  return (
    <Dialog
      open={!!view}
      onOpenChange={close}
      onCloseAutoFocus={restore}
      title="Select a repository"
      description={`Choose a repository to open ${view?.label ?? "this tool"}.`}
      className="ws-dialog"
    >
      {view && <SavedChoices view={view} close={close} />}
      <Link className="ws-pick" href={globalPages.import.href} onClick={close}>
        <Import size={18} />
        Import Repository
      </Link>
      <Link className="ws-secondary-link" href={globalPages.repositories.href} onClick={close}>
        Manage repositories
      </Link>
    </Dialog>
  );
}
export function GuestProfile({ help }: { help: () => void }) {
  const { account, user, name, logout } = useAccount();
  return (
    <Menu.Root>
      <Menu.Trigger className="ws-avatar" aria-label={name + " menu"}>
        <Avatar size={26} />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          className="floating menu-list ws-menu"
          align="end"
          sideOffset={9}
          collisionPadding={12}
        >
          <Menu.Label>
            {name}
            <small>
              {user
                ? "@" + user.login
                : account.state === "expired"
                  ? "Session expired"
                  : "No account connected"}
            </small>
          </Menu.Label>
          <Menu.Separator />
          <Menu.Item asChild>
            <Link href={globalPages.settings.href + (user ? "#account" : "#appearance")}>
              <MonitorCog size={16} />
              {user ? "Account settings" : "Appearance settings"}
            </Link>
          </Menu.Item>
          {user ? (
            <Menu.Item onSelect={logout}>Sign out</Menu.Item>
          ) : (
            <Menu.Item asChild>
              <Link href="/login">
                {account.state === "unavailable"
                  ? "Sign-in availability"
                  : "Sign in with GitHub"}
              </Link>
            </Menu.Item>
          )}
          <Menu.Item onSelect={() => requestAnimationFrame(help)}>
            <Keyboard size={16} />
            Keyboard shortcuts
          </Menu.Item>
          <Menu.Item asChild>
            <Link href="/">
              <House size={16} />
              Return to home
            </Link>
          </Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
