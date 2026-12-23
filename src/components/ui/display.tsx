import type { ComponentProps, ReactNode } from "react";
import { ChevronRight, CircleAlert, Info, CheckCircle2, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
export type Tone = "success" | "warning" | "info" | "error" | "neutral";
export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span data-tone={tone} className="badge">
      {children}
    </span>
  );
}
export function Status({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className="indicator" data-tone={tone}>
      {children}
    </span>
  );
}
export function Avatar({ name }: { name: string }) {
  return (
    <span role="img" aria-label={name} className="avatar">
      {name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0])
        .join("")
        .toUpperCase()}
    </span>
  );
}
export function Table({ className, ...props }: ComponentProps<"table">) {
  return <table className={cn("data-table", className)} {...props} />;
}
export function Separator() {
  return <hr className="border-border" />;
}
export function ScrollArea({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="overflow-auto max-h-64" tabIndex={0} role="region" aria-label={label}>
      {children}
    </div>
  );
}
export function Collapsible({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="disclosure">
      <summary>
        <ChevronRight size={16} />
        {title}
      </summary>
      {children}
    </details>
  );
}
export function Shortcut({ children }: { children: ReactNode }) {
  return <kbd className="type-key">{children}</kbd>;
}
export function Breadcrumbs({ items }: { items: { label: string; href: string }[] }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap gap-2">
        {items.map(({ label, href }, i) => (
          <li key={label} className="flex items-center gap-2">
            {i > 0 && <ChevronRight size={14} aria-hidden />}
            {i === items.length - 1 ? (
              <span aria-current="page">{label}</span>
            ) : (
              <a className="text-muted-foreground hover:underline" href={href}>
                {label}
              </a>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
export function NavItem({
  sidebar,
  className,
  ...props
}: ComponentProps<"a"> & { sidebar?: boolean }) {
  return <a className={cn("nav-item", sidebar && "sidebar-item", className)} {...props} />;
}
export function Alert({
  tone,
  children,
}: {
  tone: Exclude<Tone, "neutral">;
  children: ReactNode;
}) {
  const Icon = {
    error: CircleAlert,
    info: Info,
    success: CheckCircle2,
    warning: TriangleAlert,
  }[tone];
  return (
    <div data-tone={tone} className="notice" role={tone === "error" ? "alert" : "status"}>
      <Icon size={17} aria-hidden />
      {children}
    </div>
  );
}
export function Progress({ value, label }: { value?: number; label: string }) {
  return <progress aria-label={label} max={100} value={value} />;
}
export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden className={cn("skeleton", className)} />;
}
export function StateMessage({
  kind,
  title,
  children,
}: {
  kind: "empty" | "error";
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="state-message" role={kind === "error" ? "alert" : "status"}>
      <h3 className="type-card">{title}</h3>
      {children}
    </div>
  );
}
