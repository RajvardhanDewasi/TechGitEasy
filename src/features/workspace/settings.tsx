"use client";
import { useState, useEffect, useSyncExternalStore, type ReactNode } from "react";
import { useTheme } from "next-themes";
import {
  UserRound,
  Palette,
  CodeXml,
  Network,
  ShieldCheck,
  HardDrive,
  KeyRound,
  Info,
  Search,
  RotateCcw,
  Check,
  ArrowUpRight,
  X,
} from "lucide-react";
import { z } from "zod";
import { appConfig } from "@/config/app";
import { Logo } from "@/components/logo";
import { useAccount } from "@/features/account";
import { cloud } from "./cloud";
import { Profile } from "./profile";
import { DeviceSettings, Confirm } from "./device";
import { PageHeader } from "./common";
import { globalPages } from "./routes";
import { useCollapsed, toggleCollapsed, resetSidebar } from "./preferences";
import { defaults, useOptions, saveOptions, type Options } from "./options";
import "./settings.css";

const sections = [
  [
    "profile",
    "Profile",
    UserRound,
    "Your identity and saved preferences.",
    "avatar email github name sync restore",
  ],
  [
    "appearance",
    "Appearance",
    Palette,
    "Customize this browser’s workspace.",
    "light dark system theme density compact spacing collapsed sidebar reduce motion reset",
  ],
  [
    "editor",
    "Code Editor",
    CodeXml,
    "Set your defaults for reading source.",
    "font size theme word wrap line numbers minimap monaco",
  ],
  [
    "graph",
    "Graph",
    Network,
    "Saved maps keep their own layout and labels until you reset the map.",
    "architecture layout horizontal vertical edge labels minimap animation zoom",
  ],
  [
    "privacy",
    "AI & Privacy",
    ShieldCheck,
    "How your repository data is processed.",
    "assistant gemini usage quota consent local processing",
  ],
  [
    "storage",
    "Storage",
    HardDrive,
    "Manage data saved on this device.",
    "browser local clear cache repositories snapshots analysis delete",
  ],
  [
    "account",
    "Account",
    KeyRound,
    "Manage your session and account access.",
    "sign in sign out authentication provider github danger zone delete metadata",
  ],
  [
    "about",
    "About",
    Info,
    "Product information and project links.",
    "version github built by rajvardhan dewasi",
  ],
] as const;
function watch(fn: () => void) {
  window.addEventListener("hashchange", fn);
  return () => window.removeEventListener("hashchange", fn);
}
function Row({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <div className="pref-row">
      <div>
        {title}
        <p>{hint}</p>
      </div>
      {children}
    </div>
  );
}
function Privacy() {
  const { user } = useAccount();
  const [usage, set] = useState("Checking availability…");
  useEffect(() => {
    if (!user) return;
    let active = true;
    void cloud(user.id, "usage")
      .then((response) => {
        const status = z
          .object({
            enabled: z.boolean(),
            remainingDay: z.number(),
            remainingMinute: z.number(),
          })
          .parse(response);
        if (active)
          set(
            status.enabled
              ? "Remaining requests · " +
                  status.remainingDay +
                  " today · " +
                  status.remainingMinute +
                  " this minute"
              : "Generation unavailable · No active quota",
          );
      })
      .catch(() => {
        if (active) set("Usage unavailable. Local search still works.");
      });
    return () => {
      active = false;
    };
  }, [user]);
  return (
    <>
      <Row
        title="Repository assistant"
        hint="Questions, source search and dependency lookups run on this device."
      >
        <span className="pref-tag">Local only</span>
      </Row>
      <Row
        title="Gemini usage"
        hint="Imported repositories are ineligible for external generation."
      >
        {user ? usage : "Unavailable for guests"}
      </Row>
      <h3>Data and consent</h3>
      <p>
        Imports stay in memory unless you choose to save a local copy. Saving public project
        metadata to an account requires a separate action. Your source stays in the browser.
      </p>
      <p>
        Importing from GitHub contacts GitHub directly. Analysis never sends source to an AI
        provider. No external AI consent is active.
      </p>
    </>
  );
}
function EditorPreview({ prefs: p }: { prefs: Options }) {
  const { resolvedTheme } = useTheme();
  const dark = p.theme === "Workspace" ? resolvedTheme !== "light" : p.theme === "Dark";
  return (
    <div
      className="pref-code"
      data-dark={dark}
      aria-label="Read-only code preview"
      role="region"
    >
      <div>index.ts</div>
      <div style={{ fontSize: p.size + "px" }}>
        <div
          style={{
            whiteSpace: p.wrap ? "pre-wrap" : "pre",
            overflowWrap: p.wrap ? "anywhere" : "normal",
          }}
        >
          {[
            "export function dependencies(module: Module) {",
            "  return module.imports.filter(edge => edge.resolved).map(edge => edge.target);",
            "}",
          ].map((line, i) => (
            <div key={line}>
              {p.lines && <span aria-hidden>{i + 1}</span>}
              <code>{line}</code>
            </div>
          ))}
        </div>
        {p.mini && (
          <aside aria-hidden>
            <i />
            <i />
            <i />
          </aside>
        )}
      </div>
    </div>
  );
}
function GraphPreview({ prefs: p }: { prefs: Options }) {
  const [active, select] = useState("graph.ts");
  return (
    <div
      className="pref-map"
      data-horizontal={p.layout === "Horizontal"}
      data-motion={p.motion && !p.reduce}
      role="group"
      aria-label="Graph preview"
    >
      {["graph.ts", "index.ts"].map((node, i) => (
        <div className="pref-point" key={node}>
          {i === 1 && <span aria-hidden>{p.labels ? "Imports" : ""}</span>}
          <button
            aria-pressed={active === node}
            onClick={() => select(node)}
            title="Select preview node"
          >
            {node}
          </button>
        </div>
      ))}
      {p.map && (
        <small aria-hidden>
          <i data-on={active === "graph.ts"} />
          <i data-on={active === "index.ts"} />
        </small>
      )}
    </div>
  );
}
export function SettingsPage() {
  const { theme, setTheme } = useTheme(),
    p = useOptions(),
    collapsed = useCollapsed();
  const hash = useSyncExternalStore(
    watch,
    () => location.hash.slice(1),
    () => "",
  );
  const [query, search] = useState(""),
    [stamp, notify] = useState(0);
  const results = sections.filter(([id, label, , hint, terms]) =>
    query
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .every((q) => (id + " " + label + " " + hint + " " + terms).toLowerCase().includes(q)),
  );
  const current = results.find((s) => s[0] === hash) ?? results[0];
  const id = current?.[0];
  useEffect(() => {
    if (!stamp) return;
    const timer = setTimeout(() => notify(0), 2000);
    return () => clearTimeout(timer);
  }, [stamp]);
  function update(values: Partial<Options>) {
    saveOptions({ ...p, ...values });
    notify(Date.now());
  }
  function reset() {
    if (id === "appearance") {
      resetSidebar();
      setTheme("dark");
      update({ dense: defaults.dense, reduce: defaults.reduce });
    }
    if (id === "editor")
      update({
        size: defaults.size,
        theme: defaults.theme,
        wrap: defaults.wrap,
        lines: defaults.lines,
        mini: defaults.mini,
      });
    if (id === "graph")
      update({
        layout: defaults.layout,
        map: defaults.map,
        labels: defaults.labels,
        motion: defaults.motion,
      });
  }
  function toggle(
    key: "wrap" | "lines" | "mini" | "labels" | "map" | "motion" | "reduce" | "collapsed",
    title: string,
    hint: string,
  ) {
    const checked = key === "collapsed" ? collapsed : p[key];
    return (
      <Row title={title} hint={hint}>
        <button
          className="pref-toggle"
          role="switch"
          aria-label={title}
          aria-checked={checked}
          title={hint}
          onClick={() => {
            if (key === "collapsed") {
              toggleCollapsed();
              notify(Date.now());
            } else update({ [key]: !checked });
          }}
        />
      </Row>
    );
  }
  function choice(key: "size" | "theme", title: string, hint: string, values: string[]) {
    return (
      <Row title={title} hint={hint}>
        <select
          aria-label={title}
          value={p[key]}
          onChange={(e) => update({ [key]: e.target.value })}
        >
          {values.map((v) => (
            <option key={v} value={v}>
              {v}
              {key === "size" ? " px" : ""}
            </option>
          ))}
        </select>
      </Row>
    );
  }
  function segments(
    title: string,
    values: string[],
    value: string,
    change: (v: string) => void,
  ) {
    return (
      <div className="pref-segments" role="group" aria-label={title}>
        {values.map((v) => (
          <button key={v} aria-pressed={value === v} onClick={() => change(v)}>
            {v}
          </button>
        ))}
      </div>
    );
  }
  return (
    <div className="ws-page prefs">
      <PageHeader
        page={globalPages.settings}
        description="Manage your workspace and account."
      />
      <div className="pref-layout">
        <nav aria-label="Settings sections">
          <div className="pref-search">
            <Search size={15} />
            <input
              type="search"
              aria-label="Search settings"
              placeholder="Search settings"
              value={query}
              onChange={(e) => search(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") search("");
              }}
            />
            {query && (
              <button aria-label="Clear search" onClick={() => search("")}>
                <X size={15} />
              </button>
            )}
          </div>
          <div className="pref-nav">
            {results.map(([key, name, Icon]) => (
              <a
                key={key}
                href={"#" + key}
                aria-current={key === id ? "location" : undefined}
                onClick={() => search("")}
              >
                <Icon size={16} />
                {name}
              </a>
            ))}
          </div>
          {current && (
            <select
              className="pref-mobile"
              aria-label="Settings section"
              value={id}
              onChange={(e) => {
                location.hash = e.target.value;
                search("");
              }}
            >
              {results.map(([key, name]) => (
                <option key={key} value={key}>
                  {name}
                </option>
              ))}
            </select>
          )}
        </nav>
        {current ? (
          <section className="pref-section" aria-label={current[1]} key={id}>
            <header>
              <div>
                <h2>{current[1]}</h2>
                <p>{current[3]}</p>
              </div>
              {(id === "editor" || id === "appearance" || id === "graph") && (
                <button
                  title="Restore defaults for this section"
                  className="pref-reset"
                  onClick={reset}
                >
                  <RotateCcw size={14} />
                  Reset
                </button>
              )}
            </header>
            <div className="pref-feedback" role="status">
              {!!stamp && (
                <>
                  <Check size={13} /> Preferences applied
                </>
              )}
            </div>
            {id === "profile" && <Profile />}
            {id === "account" && <Profile accountPage />}
            {id === "appearance" && (
              <>
                <h3>Theme</h3>
                <div className="pref-themes">
                  {["Light", "Dark", "System"].map((label) => (
                    <button
                      key={label}
                      aria-pressed={theme === label.toLowerCase()}
                      onClick={() => {
                        setTheme(label.toLowerCase());
                        notify(Date.now());
                      }}
                    >
                      <span data-look={label}>
                        <i />
                        <i />
                        <i />
                        <i />
                      </span>
                      {label}
                      {theme === label.toLowerCase() && <Check size={14} />}
                    </button>
                  ))}
                </div>
                <Row title="Interface density" hint="Adjust spacing in repository tools.">
                  {segments(
                    "Interface density",
                    ["Default", "Compact"],
                    p.dense ? "Compact" : "Default",
                    (v) => update({ dense: v === "Compact" }),
                  )}
                </Row>
                {toggle("collapsed", "Collapsed sidebar", "Show icons in the desktop sidebar.")}
                {toggle("reduce", "Reduce motion", "Limit transitions and graph movement.")}
                <div className="pref-foot">
                  <Confirm
                    label="Reset workspace preferences"
                    description="Restore dark theme, automatic sidebar and default tool settings in this browser. Cloud preferences stay unchanged."
                    action={() => {
                      saveOptions();
                      resetSidebar();
                      setTheme("dark");
                      notify(Date.now());
                    }}
                  />
                </div>
              </>
            )}
            {id === "editor" && (
              <>
                <EditorPreview prefs={p} />
                {choice("size", "Font size", "Text size in pixels.", [
                  "12",
                  "14",
                  "16",
                  "18",
                  "20",
                ])}
                {choice(
                  "theme",
                  "Editor theme",
                  "Match the workspace or override Monaco colors.",
                  ["Workspace", "Light", "Dark"],
                )}
                {toggle("wrap", "Word wrap", "Wrap long lines to the editor width.")}
                {toggle("lines", "Line numbers", "Show source line positions.")}
                {toggle(
                  "mini",
                  "Editor minimap",
                  "Show a compact file overview in desktop Monaco.",
                )}
              </>
            )}
            {id === "graph" && (
              <>
                <GraphPreview prefs={p} />
                <Row title="Default layout" hint="Choose the direction of dependencies.">
                  {segments("Default layout", ["Horizontal", "Vertical"], p.layout, (v) =>
                    update({ layout: v }),
                  )}
                </Row>
                {toggle("labels", "Edge labels", "Show relationship names when space permits.")}
                {toggle("map", "Minimap", "Show the viewport within the graph.")}
                {toggle(
                  "motion",
                  "Animate zoom",
                  "Smooth focus transitions when reduced motion is off.",
                )}
              </>
            )}
            {id === "privacy" && <Privacy />}
            {id === "storage" && <DeviceSettings />}
            {id === "about" && (
              <>
                <div className="pref-row">
                  <Logo />
                  <span className="pref-tag">v{appConfig.version}</span>
                </div>
                <div className="pref-row">
                  Built by Rajvardhan Dewasi
                  <a
                    className="jump"
                    href="https://github.com/RajvardhanDewasi/TechGitEasy"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    GitHub <ArrowUpRight size={15} />
                  </a>
                </div>
              </>
            )}
          </section>
        ) : (
          <div role="status">No matching settings. Try “theme” or “minimap”.</div>
        )}
      </div>
    </div>
  );
}
