import { useSyncExternalStore } from "react";
export const defaults = {
  size: "14",
  wrap: true,
  lines: true,
  mini: false,
  theme: "Workspace",
  layout: "Vertical",
  labels: true,
  map: true,
  motion: true,
  reduce: false,
  dense: false,
};
export type Options = typeof defaults;
const key = "techgiteasy-tools";
let fallback: string | undefined;
const encode = JSON.stringify(defaults);
function read() {
  try {
    return fallback ?? localStorage.getItem(key) ?? encode;
  } catch {
    return fallback ?? encode;
  }
}
function listen(update: () => void) {
  window.addEventListener("storage", update);
  window.addEventListener(key, update);
  return () => {
    window.removeEventListener("storage", update);
    window.removeEventListener(key, update);
  };
}
export function useOptions() {
  const raw = useSyncExternalStore(listen, read, () => encode);
  try {
    const saved: unknown = JSON.parse(raw);
    if (saved && typeof saved === "object") {
      const result = { ...defaults };
      for (const [k, v] of Object.entries(defaults)) {
        const val: unknown = Reflect.get(saved, k);
        if (typeof v === "boolean" && typeof val === "boolean")
          Object.assign(result, { [k]: val });
      }
      if (
        "size" in saved &&
        typeof saved.size === "string" &&
        ["12", "14", "16", "18", "20"].includes(saved.size)
      )
        result.size = saved.size;
      if ("theme" in saved && (saved.theme === "Dark" || saved.theme === "Light"))
        result.theme = saved.theme;
      if ("layout" in saved && saved.layout === "Horizontal") result.layout = saved.layout;
      return result;
    }
  } catch {
    /* Ignore malformed local preferences. */
  }
  return defaults;
}
export function saveOptions(value?: Options) {
  const raw = value ? JSON.stringify(value) : undefined;
  try {
    if (raw) localStorage.setItem(key, raw);
    else localStorage.removeItem(key);
    fallback = undefined;
  } catch {
    fallback = raw ?? encode;
  }
  window.dispatchEvent(new Event(key));
}
