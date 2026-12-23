import { cn } from "@/lib/utils";
import { appConfig } from "@/config/app";
export function Logo({
  variant = "horizontal",
  className,
}: {
  variant?: "horizontal" | "mark" | "compact" | "monochrome" | "wordmark";
  className?: string;
}) {
  const compact = variant === "compact";
  return (
    <span className={cn("logo", className)} data-variant={variant}>
      {variant !== "wordmark" && (
        <svg viewBox="0 0 40 40" aria-hidden="true" fill="currentColor">
          {compact && <rect width="40" height="40" rx="9" />}
          <g
            className={compact ? "logo-inset" : undefined}
            transform={compact ? "translate(4 5) scale(.8)" : "translate(0 1)"}
          >
            <path d="M10 4H39L35 10H21V21L27 16L30 21L21 29V37H15V10H10Z" />
            <path
              fillRule="evenodd"
              d="M1 7a6 6 0 1 0 12 0A6 6 0 1 0 1 7M5 7a2 2 0 1 0 4 0A2 2 0 1 0 5 7M25 17a6 6 0 1 0 12 0A6 6 0 1 0 25 17M29 17a2 2 0 1 0 4 0A2 2 0 1 0 29 17"
            />
          </g>
        </svg>
      )}
      <span
        className={variant === "horizontal" || variant === "wordmark" ? "wordmark" : "sr-only"}
      >
        {appConfig.name}
      </span>
    </span>
  );
}
