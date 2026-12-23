"use client";
import { Moon, Sun, Monitor } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
const subscribe = () => () => {};
export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return (
    <div role="group" aria-label="Color theme" className="theme-toggle">
      {(
        [
          ["dark", Moon],
          ["light", Sun],
          ["system", Monitor],
        ] as const
      ).map(([name, Icon]) => (
        <button
          key={name}
          type="button"
          title={name === "system" ? "Follow device theme" : name + " theme"}
          aria-label={`Use ${name} theme`}
          aria-pressed={mounted && theme === name}
          onClick={() => setTheme(name)}
        >
          <Icon size={16} aria-hidden />
        </button>
      ))}
    </div>
  );
}
