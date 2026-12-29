import { describe, expect, it } from "vitest";
import { globalPages, views, workspaceLocation, root } from "@/features/workspace/routes";
import { workspaceShortcut } from "@/features/workspace/preferences";

describe("workspace routes", () => {
  it("identifies every global page without restoring stale repository state", () => {
    for (const { href, label } of Object.values(globalPages)) {
      const location = workspaceLocation(href);
      expect(location.context.status).toBe("none");
      expect(location.active).toBe(href);
      expect(location.crumbs.map((c) => c.label)).toEqual(["Workspace", label]);
    }
  });
  it("never resolves obsolete bundled destinations to an import", () => {
    expect(new Set(views.map((view) => view.id)).size).toBe(8);
    expect(views.map((v) => v.id)).not.toContain("quality");
    expect(views.find((v) => v.id === "api")?.group).toBe("Explore");
    for (const view of views) {
      const href = root + "/papertrade/" + view.id;
      const location = workspaceLocation(href + "/");
      expect(location.context.status).toBe("unavailable");
      expect(location.active).toBeNull();
    }
  });
  it("never substitutes the demo for an unknown repository or view", () => {
    const missing = workspaceLocation(root + "/unknown/code");
    expect(missing.context.status).toBe("unavailable");
    expect(missing.active).toBeNull();
    expect(workspaceLocation(root + "/papertrade/overview/code").active).toBeNull();
    expect(workspaceLocation("/other/papertrade/code").active).toBeNull();
    expect(workspaceLocation(root + "/papertrade/unknown").active).toBeNull();
  });
  it("protects editing, browser combinations and repeated keydown events", () => {
    const key = {
      key: "k",
      ctrlKey: true,
      shiftKey: false,
      metaKey: false,
      altKey: false,
      repeat: false,
      defaultPrevented: false,
    };
    expect(workspaceShortcut(key, false)).toBe("palette");
    expect(workspaceShortcut({ ...key, ctrlKey: false, metaKey: true, key: "b" }, false)).toBe(
      "sidebar",
    );
    expect(workspaceShortcut({ ...key, ctrlKey: false, key: "?", shiftKey: true }, false)).toBe(
      "help",
    );
    for (const ignored of [
      { altKey: true },
      { shiftKey: true },
      { repeat: true },
      { defaultPrevented: true },
      { metaKey: true },
    ]) {
      expect(workspaceShortcut({ ...key, ...ignored }, false)).toBeNull();
    }
    expect(workspaceShortcut(key, true)).toBeNull();
  });
});
