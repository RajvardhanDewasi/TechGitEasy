import type { ComponentProps, ReactNode } from "react";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

export function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <label className="type-label" htmlFor={id}>
        {label}
      </label>
      {children}
      {(error || hint) && (
        <span
          id={id + "-note"}
          role={error ? "alert" : undefined}
          className={cn("text-xs", error ? "text-destructive" : "text-muted-foreground")}
        >
          {error || hint}
        </span>
      )}
    </div>
  );
}
export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn("control", className)} {...props} />;
}
export function SearchInput(props: ComponentProps<"input">) {
  return (
    <div className="search-box">
      <Search size={16} aria-hidden />
      <Input {...props} type="search" />
    </div>
  );
}
export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn("control", className)} {...props} />;
}
export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cn("control", className)} {...props} />;
}
export function Checkbox({ children, ...props }: ComponentProps<"input">) {
  return (
    <label className="check">
      <input type="checkbox" {...props} />
      {children}
    </label>
  );
}
export function Switch({ children, ...props }: ComponentProps<"input">) {
  return (
    <label className="check">
      <input role="switch" type="checkbox" {...props} />
      {children}
    </label>
  );
}
