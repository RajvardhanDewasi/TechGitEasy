import { paperTrade } from "@/config/sample";
import { useState } from "react";
import { Tabs } from "radix-ui";
import { Network, Waypoints, Radio, CodeXml, FolderOpen, ArrowRight } from "lucide-react";
import { BranchBadge, CodeBlock } from "@/components/ui/developer";
import { components, edges, ids, filename, type Id } from "./sample";
import { DependencyMap, NodeIcon } from "./dependency-map";
import { ImpactEvidence } from "./evidence";
const modes = [
  ["Architecture", Network],
  ["Dependencies", Waypoints],
  ["Impact Analysis", Radio],
  ["Source Code", CodeXml],
] as const;
export default function ProductPreview() {
  const [id, select] = useState<Id | null>("value");
  const [mode, switchMode] = useState("Architecture");
  return (
    <Tabs.Root className="demo-window" value={mode} onValueChange={switchMode}>
      <div className="demo-tools">
        <div>
          <FolderOpen size={17} />
          {paperTrade.name} <BranchBadge name={paperTrade.branch} />
        </div>
        <Tabs.List aria-label="Demo view">
          {modes.map(([name, Icon]) => (
            <Tabs.Trigger key={name} value={name}>
              <Icon size={15} />
              {name}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
      </div>
      <div className="demo-body">
        <nav aria-label="Sample repository files">
          <div className="mono-label">Files · Sample</div>
          {["src", "tests"].map((folder) => (
            <div key={folder}>
              <strong>
                <FolderOpen size={15} />
                {folder}
              </strong>
              {ids
                .filter((key) => components[key].path.startsWith(folder + "/"))
                .map((key) => (
                  <button
                    key={key}
                    title={components[key].path}
                    aria-pressed={key === id}
                    onClick={() => select(key)}
                  >
                    <NodeIcon id={key} />
                    {filename(key)}
                  </button>
                ))}
            </div>
          ))}
        </nav>
        <div className="mobile-file">
          <label>
            Sample file{" "}
            <select
              className="control"
              value={id ?? ""}
              onChange={(e) => select(e.target.value as Id)}
            >
              <option disabled value="">
                Select a file
              </option>
              {ids.map((key) => (
                <option key={key} value={key}>
                  {components[key].path}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="demo-display">
          <Tabs.Content value="Architecture">
            <DependencyMap selected={id} onSelect={select} />
          </Tabs.Content>
          <Tabs.Content value="Dependencies">
            <h3>Dependency links</h3>
            <p>Select a relationship to open its source file.</p>
            {edges.map((link) => (
              <button
                className="dependency-row"
                key={link.from + link.to}
                onClick={() => {
                  select(link.from);
                  switchMode("Source Code");
                }}
              >
                <span>
                  {filename(link.from)} · {link.line}
                </span>
                <ArrowRight size={14} />
                <span>{components[link.to].name}</span>
                <small>
                  {link.inferred ? "Inferred" : link.from === "route" ? "Handler" : "Call"}
                </small>
              </button>
            ))}
          </Tabs.Content>
          <Tabs.Content value="Impact Analysis">
            {id ? (
              <>
                <h3>{components[id].name}</h3>
                <p>Potential dependents · static sample</p>
                <ImpactEvidence id={id} />
              </>
            ) : (
              <p>Choose a file to inspect its dependents.</p>
            )}
          </Tabs.Content>
          <Tabs.Content value="Source Code">
            {id ? (
              <>
                <h3>Sample source</h3>
                <CodeBlock file={components[id].path} code={components[id].code} />
              </>
            ) : (
              <p>Choose a file to read its source.</p>
            )}
          </Tabs.Content>
        </div>
      </div>
    </Tabs.Root>
  );
}
