"use client";
import { useState } from "react";
import { useTheme } from "next-themes";

import { Profile } from "./profile";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Switch, Select } from "@/components/ui/fields";
import { DeviceSettings, Confirm } from "./device";
import { PageHeader } from "./common";
import { globalPages } from "./routes";

import { useCollapsed, toggleCollapsed, resetSidebar } from "./preferences";
import { useOptions, saveOptions } from "./options";
export function SettingsPage() {
  const { setTheme } = useTheme();
  const collapsed = useCollapsed(),
    prefs = useOptions();
  const [notice, announce] = useState("");
  function flag(
    key: "wrap" | "lines" | "mini" | "labels" | "map" | "reduce" | "motion" | "dense",
    label: string,
  ) {
    return (
      <Switch
        checked={prefs[key]}
        onChange={() => saveOptions({ ...prefs, [key]: !prefs[key] })}
      >
        {label}
      </Switch>
    );
  }
  function choice(key: "size" | "theme" | "layout", label: string, values: string[]) {
    return (
      <label className="bar">
        {label}
        <Select
          value={prefs[key]}
          onChange={(e) => saveOptions({ ...prefs, [key]: e.target.value })}
        >
          {values.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </Select>
      </label>
    );
  }
  return (
    <div className="ws-page lab">
      <PageHeader
        page={globalPages.settings}
        description="Personalize this browser’s workspace."
      />
      <Profile />
      <section className="ws-setting">
        <h2>Appearance</h2>
        <div className="bar">
          <ThemeToggle />
          <Switch checked={collapsed} onChange={toggleCollapsed}>
            Collapsed sidebar
          </Switch>
          {flag("dense", "Compact spacing")}
          {flag("reduce", "Reduce motion")}
        </div>
      </section>
      <section className="ws-setting">
        <h2>Editor</h2>
        <div className="stack">
          <div className="bar">
            {choice("size", "Font size", ["12", "14", "16", "18", "20"])}
            {choice("theme", "Editor theme", ["Workspace", "Light", "Dark"])}
          </div>
          <div className="bar">
            {flag("wrap", "Word wrap")}
            {flag("lines", "Line numbers")}
            {flag("mini", "Editor minimap")}
          </div>
          <p>Editor theme and minimap apply to desktop Monaco.</p>
        </div>
      </section>
      <section className="ws-setting">
        <h2>Architecture</h2>
        <p>
          Saved layouts take precedence. Reset the map to apply the default layout and edge
          labels.
        </p>
        <div className="bar">
          {choice("layout", "Default layout", ["Vertical", "Horizontal"])}
          {flag("labels", "Edge labels")}
          {flag("map", "Minimap")}
          {flag("motion", "Animate zoom")}
        </div>
      </section>
      <section className="ws-setting">
        <h2>AI and privacy</h2>
        <p>
          The assistant searches your repository on this device. Imported source is not eligible
          for Gemini.
        </p>
      </section>
      <DeviceSettings />
      <section className="ws-setting">
        <h2>Interface preferences</h2>
        <div className="stack">
          <p>These defaults apply to every user of this browser profile.</p>
          <div className="bar">
            <Confirm
              label="Reset workspace preferences"
              description="Restore dark theme, automatic sidebar and default tool settings in this browser. Cloud preferences stay unchanged."
              action={() => {
                saveOptions();
                resetSidebar();
                setTheme("dark");
                announce("Workspace preferences reset.");
              }}
            />
          </div>
          <p role="status">{notice}</p>
        </div>
      </section>
      <section className="ws-setting">
        <h2>About</h2>
        <Logo />
        <p>Rajvardhan Dewasi’s B.Tech capstone</p>
      </section>
    </div>
  );
}
