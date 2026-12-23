import { useSyncExternalStore } from "react";

const key = "techgiteasy-sidebar";
const tablet = "(max-width: 1023px)";
export const phone = "(max-width: 700px)";
let fallback: boolean | undefined;
function readCollapsed() {
  if (fallback !== undefined) return fallback;
  try {
    const value = localStorage.getItem(key);
    if (value === "collapsed" || value === "expanded") return value === "collapsed";
  } catch {
    /* Privacy mode can disable storage. */
  }
  return window.matchMedia(tablet).matches;
}
function subscribe(update: () => void) {
  const media = window.matchMedia(tablet);
  media.addEventListener("change", update);
  window.addEventListener("storage", update);
  window.addEventListener("workspace-sidebar", update);
  return () => {
    media.removeEventListener("change", update);
    window.removeEventListener("storage", update);
    window.removeEventListener("workspace-sidebar", update);
  };
}
export function useCollapsed() {
  return useSyncExternalStore(subscribe, readCollapsed, () => false);
}
export function toggleCollapsed() {
  const next = !readCollapsed();
  try {
    localStorage.setItem(key, next ? "collapsed" : "expanded");
    fallback = undefined;
  } catch {
    fallback = next;
  }
  window.dispatchEvent(new Event("workspace-sidebar"));
}

type ShortcutEvent = Pick<
  KeyboardEvent,
  "key" | "ctrlKey" | "metaKey" | "shiftKey" | "altKey" | "repeat" | "defaultPrevented"
>;
export function workspaceShortcut(event: ShortcutEvent, editing: boolean) {
  if (editing || event.altKey || event.repeat || event.defaultPrevented) return null;
  if (event.key === "?" && !event.ctrlKey && !event.metaKey) return "help";
  if (event.ctrlKey === event.metaKey || event.shiftKey) return null;
  switch (event.key.toLowerCase()) {
    case "k":
      return "palette";
    case "b":
      return "sidebar";
    default:
      return null;
  }
}

export function resetSidebar() {
  try {
    localStorage.removeItem(key);
    fallback = undefined;
  } catch {
    fallback = window.matchMedia(tablet).matches;
  }
  window.dispatchEvent(new Event("workspace-sidebar"));
}
