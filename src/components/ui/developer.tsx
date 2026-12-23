"use client";
import { useState } from "react";
import { Check, Copy, FileCode2, GitBranch, BookMarked, FileText } from "lucide-react";
import { Badge, type Tone } from "./display";
import { Button } from "./button";

export function CopyButton({ value, label = "Copy" }: { value: string; label?: string }) {
  const [status, setStatus] = useState<"ready" | "copied" | "failed">("ready");
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  }
  return (
    <span className="inline-flex items-center gap-1">
      <span role="status" className="text-xs">
        {status === "copied" ? "Copied" : status === "failed" ? "Copy failed" : ""}
      </span>
      <Button
        variant="ghost"
        iconOnly
        aria-label={label}
        onBlur={() => setStatus("ready")}
        onClick={copy}
      >
        {status === "copied" ? <Check size={16} /> : <Copy size={16} />}
      </Button>
    </span>
  );
}
export function FileIcon({ path }: { path: string }) {
  const Icon = /\.[jt]sx?$/.test(path) ? FileCode2 : FileText;
  return <Icon aria-hidden size={16} className="text-node-file" />;
}
export function RepositoryId({ owner, name }: { owner: string; name: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <BookMarked size={16} aria-hidden />
      {owner} / <strong>{name}</strong>
    </span>
  );
}
export function BranchBadge({ name }: { name: string }) {
  return (
    <Badge>
      <GitBranch size={14} />
      {name}
    </Badge>
  );
}
export function CommitHash({ hash }: { hash: string }) {
  return <code title={hash}>{hash.slice(0, 7)}</code>;
}
export function Language({ name }: { name: string }) {
  return <span className="indicator text-node-file">{name}</span>;
}
export function AnalysisBadge({
  status,
}: {
  status: "Pending" | "Analyzing" | "Complete" | "Failed";
}) {
  const tones: Record<typeof status, Tone> = {
    Pending: "neutral",
    Analyzing: "info",
    Complete: "success",
    Failed: "error",
  };
  return <Badge tone={tones[status]}>{status}</Badge>;
}
export function Relationship({ children }: { children: string }) {
  return <span className="type-meta">{children}</span>;
}
export function SourceLink({ file, line, href }: { file: string; line: number; href: string }) {
  return (
    <a
      className="inline-flex items-center gap-2 font-mono text-primary underline-offset-4 hover:underline"
      href={href}
    >
      <FileIcon path={file} />
      {file}:{line}
    </a>
  );
}
export function CodeBlock({
  code,
  file,
  id,
  highlightLine,
}: {
  code: string;
  file: string;
  id?: string;
  highlightLine?: number;
}) {
  return (
    <figure className="code-block" id={id}>
      <figcaption className="flex justify-between items-center px-4 py-1 border-b border-border">
        <span className="inline-flex items-center gap-2 font-mono">
          <FileIcon path={file} />
          {file}
        </span>
        <CopyButton label="Copy source" value={code} />
      </figcaption>
      <pre className="type-code overflow-auto p-4" tabIndex={0} aria-label={file}>
        <code>
          {highlightLine
            ? code.split("\n").map((line, i) => (
                <span
                  key={i}
                  className={
                    i + 1 === highlightLine ? "bg-[var(--chip)] text-primary" : undefined
                  }
                >
                  {i > 0 && "\n"}
                  {line}
                </span>
              ))
            : code}
        </code>
      </pre>
    </figure>
  );
}
