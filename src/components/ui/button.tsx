import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { Spinner } from "./spinner";

type Props = ComponentProps<"button"> & {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "destructive";
  loading?: boolean;
} & ({ iconOnly: true; "aria-label": string } | { iconOnly?: false });

export function Button({
  variant = "primary",
  iconOnly,
  loading = false,
  disabled,
  children,
  className,
  type = "button",
  ...props
}: Props) {
  return (
    <button
      type={type}
      data-slot="button"
      data-variant={variant}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn("button", iconOnly && "square", className)}
      {...props}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}
