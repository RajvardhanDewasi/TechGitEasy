import Link from "next/link";
import { useState, type ReactNode } from "react";
import {
  ArrowRight,
  Clock3,
  Files,
  FolderGit2,
  GitCompare,
  Network,
  CodeXml,
  ShieldCheck,
  Layers,
  Database,
  Boxes,
  Atom,
  Server,
  Container,
  TestTube2,
  Braces,
} from "lucide-react";
import { BranchBadge } from "@/components/ui/developer";
import { Badge } from "@/components/ui/display";
import { demoHref } from "./routes";

const shortcuts = [
  ["architecture", "Architecture", Network],
  ["code", "Code", CodeXml],
  ["impact", "Impact", GitCompare],
  ["quality", "Quality", ShieldCheck],
] as const;
export type Shortcut = (typeof shortcuts)[number][0];

export function Technologies({ names }: { names: string[] }) {
  const [expanded, toggle] = useState(false);
  const all = Array.from(new Set(names.filter(Boolean)));
  return (
    <div className="bar repo-tags">
      {all.slice(0, expanded ? undefined : 6).map((name) => {
        const [Icon, tone] = /react|vue|angular/i.test(name)
          ? ([Atom, "sky"] as const)
          : /mongo|prisma|sql|redis/i.test(name)
            ? ([Database, "violet"] as const)
            : /jest|vitest/i.test(name)
              ? ([TestTube2, "green"] as const)
              : /node|express|fastify/i.test(name)
                ? ([Server, "green"] as const)
                : /docker/i.test(name)
                  ? ([Container, "sky"] as const)
                  : /script|jsx|tsx/i.test(name)
                    ? ([Braces, "sky"] as const)
                    : ([Boxes, "violet"] as const);
        return (
          <span key={name} data-tone={tone}>
            <Icon size={14} aria-hidden />
            {name}
          </span>
        );
      })}
      {all.length > 6 && (
        <button className="jump" aria-expanded={expanded} onClick={() => toggle(!expanded)}>
          {expanded ? "Show less" : "+" + (all.length - 6) + " more"}
        </button>
      )}
    </div>
  );
}
function age(time: number) {
  const seconds = Math.max(0, (Date.now() - time) / 1000);
  for (const [unit, size] of [
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
  ] as const)
    if (seconds >= size)
      return new Intl.RelativeTimeFormat("en").format(-Math.floor(seconds / size), unit);
  return "just now";
}

export function RepositoryCard({
  name,
  status,
  description,
  tags,
  branch,
  files,
  bytes,
  snapshots,
  time,
  last,
  menu,
  children,
  open,
  busy,
  metadataOnly,
  partial,
}: {
  name: string;
  status: string;
  description: string;
  tags: string[];
  branch?: string;
  files: number;
  bytes?: number;
  snapshots: number;
  time?: number;
  last?: number;
  menu: ReactNode;
  children: ReactNode;
  open?: (tool?: Shortcut) => void;
  busy?: boolean;
  metadataOnly?: boolean;
  partial?: boolean;
}) {
  const title = (
    <>
      <FolderGit2 size={20} className="text-primary" aria-hidden />
      {name}
    </>
  );
  const label = busy ? "Opening…" : "Open repository";
  const stamp = last || time;
  return (
    <article className="box repo-card" aria-label={name} aria-busy={!!busy}>
      <header className="bar spread">
        <h2 className="bar">
          {metadataOnly ? (
            title
          ) : open ? (
            <button disabled={busy} onClick={() => open()} className="bar">
              {title}
            </button>
          ) : (
            <Link href={demoHref()} className="bar">
              {title}
            </Link>
          )}
          <Badge tone={partial || metadataOnly ? undefined : "success"}>{status}</Badge>
        </h2>
        {menu}
      </header>
      <p>{description}</p>
      <div className="bar repo-meta">
        {branch && <BranchBadge name={branch} />}
        <span>
          <Files size={14} />
          {files.toLocaleString()} {files === 1 ? "file" : "files"}
        </span>
        {bytes !== undefined && (
          <span title={bytes.toLocaleString() + " bytes"}>
            {bytes < 1024
              ? bytes + " B"
              : bytes < 1048576
                ? Math.round(bytes / 1024) + " KiB"
                : (bytes / 1048576).toFixed(1) + " MiB"}
          </span>
        )}
        <span>
          <Layers size={14} />
          {snapshots} {snapshots === 1 ? "snapshot" : "snapshots"}
        </span>
        {!!stamp && (
          <time
            dateTime={new Date(stamp).toISOString()}
            title={new Date(stamp).toLocaleString()}
          >
            <Clock3 size={14} />
            {last ? "Opened" : "Imported"} {age(stamp)}
          </time>
        )}
      </div>
      <Technologies names={tags} />
      {!metadataOnly && (
        <div className="bar repo-shortcuts">
          {shortcuts.map(([id, text, Icon]) =>
            open ? (
              <button className="pill" key={id} disabled={busy} onClick={() => open(id)}>
                <Icon size={15} />
                {text}
              </button>
            ) : (
              <Link key={id} className="pill" href={demoHref(id)}>
                <Icon size={15} />
                {text}
              </Link>
            ),
          )}
          {open ? (
            <button
              disabled={busy}
              className="jump"
              aria-label={label + " · " + name}
              onClick={() => open()}
            >
              {label}
              <ArrowRight size={16} />
            </button>
          ) : (
            <Link className="jump" href={demoHref()}>
              {label}
              <ArrowRight size={16} />
            </Link>
          )}
        </div>
      )}
      {children}
    </article>
  );
}
