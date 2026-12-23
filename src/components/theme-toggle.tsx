"use client";
import { Moon, Sun } from "lucide-react";
import { useState } from "react";
export function ThemeToggle() {
  const [light, setLight] = useState(false);
  return (
    <button
      className="theme-toggle"
      aria-label={light ? "Use dark theme" : "Use light theme"}
      onClick={() => {
        document.documentElement.dataset.theme = light ? "dark" : "light";
        setLight(!light);
      }}
    >
      {light ? <Moon size={18} /> : <Sun size={18} />}
    </button>
  );
}
