"use client";
import { useState } from "react";
import { ArrowRight, ChevronDown, Plus, Star, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Field,
  Input,
  Textarea,
  SearchInput,
  Checkbox,
  Select,
  Switch,
} from "@/components/ui/fields";
import {
  Toast,
  Popover,
  Tooltip,
  Sheet,
  Dialog,
  Confirmation,
  Dropdown,
  Tabs,
} from "@/components/ui/interactive";
import {
  Status,
  Progress,
  StateMessage,
  Alert,
  Skeleton,
  Badge,
  Shortcut,
  NavItem,
  Avatar,
  Table,
  ScrollArea,
  Collapsible,
  Separator,
  Breadcrumbs,
} from "@/components/ui/display";
import {
  RepositoryId,
  BranchBadge,
  CommitHash,
  Language,
  AnalysisBadge,
  SourceLink,
  CodeBlock,
  CopyButton,
} from "@/components/ui/developer";
import { GraphEdge, GraphNode, type NodeKind, type NodeState } from "@/components/graph";
import { components, ids } from "@/components/landing/snapshot";
const demoFiles = ids.map((id) => ({ path: components[id].path, source: components[id].code }));

export function Buttons() {
  const [action, setAction] = useState("");
  const [starred, setStarred] = useState(false);
  return (
    <>
      <div className="sample-row">
        {(["primary", "secondary", "outline", "ghost", "destructive"] as const).map(
          (variant) => (
            <Button
              variant={variant}
              key={variant}
              className="capitalize"
              onClick={() => setAction(variant + " pressed")}
            >
              {variant}
            </Button>
          ),
        )}
        <Tooltip
          text="Star example"
          trigger={
            <Button
              variant="outline"
              iconOnly
              aria-label="Star example"
              aria-pressed={starred}
              onClick={() => setStarred(!starred)}
            >
              <Star size={16} fill={starred ? "currentColor" : "none"} />
            </Button>
          }
        />
        <Button loading>Loading</Button>
        <Button disabled>Disabled</Button>
      </div>
      <span className="type-caption" role="status">
        {action}
      </span>
    </>
  );
}

export function Fields() {
  const [label, setLabel] = useState("");
  const [query, search] = useState("");
  const [touched, touch] = useState(false);
  const invalid = touched && !label.trim();
  return (
    <form
      className="field-grid"
      onSubmit={(e) => {
        e.preventDefault();
        touch(true);
      }}
    >
      <Field
        label="Sample name"
        id="name"
        hint="Enter a name for the example."
        error={invalid ? "A name is required." : undefined}
      >
        <Input
          id="name"
          placeholder="TechGitEasy"
          aria-required
          aria-describedby="name-note"
          aria-invalid={invalid}
          value={label}
          onBlur={() => touch(true)}
          onChange={(e) => setLabel(e.target.value)}
        />
      </Field>
      <Field label="Search demo files" id="search">
        <SearchInput
          id="search"
          value={query}
          onChange={(e) => search(e.target.value)}
          placeholder="Filter filenames…"
        />
        <span role="status" className="type-caption">
          {demoFiles
            .filter((f) => f.path.includes(query.trim().toLowerCase()))
            .map((f) => f.path)
            .join(" · ") || "No matching files"}
        </span>
      </Field>
      <Field id="language" label="Language">
        <Select id="language">
          <option>TypeScript</option>
          <option>JavaScript</option>
        </Select>
      </Field>
      <Field id="notes" label="Review note">
        <Textarea id="notes" rows={2} placeholder="Add a note…" />
      </Field>
      <Checkbox defaultChecked>Show line numbers</Checkbox>
      <Switch>Group by directory</Switch>
    </form>
  );
}

export function Navigation() {
  const [view, setView] = useState("Files");
  return (
    <div className="grid gap-5">
      <Breadcrumbs
        items={[
          { label: "Design system", href: "#brand" },
          { label: "Navigation", href: "#navigation" },
        ]}
      />
      <div className="sample-row">
        <Dropdown
          trigger={
            <Button variant="outline">
              {view}
              <ChevronDown size={15} />
            </Button>
          }
          items={["Files", "Symbols", "Tests"].map((label) => ({
            label,
            action: () => setView(label),
          }))}
        />
        <NavItem href="#developer">
          Code examples <ArrowRight size={14} />
        </NavItem>
        <span className="type-caption">
          Find a component <Shortcut>Ctrl K</Shortcut>
        </span>
      </div>
      <Tabs
        label="Sample views"
        items={[
          { name: "Source", content: "Demo source · inspect.tsx" },
          { name: "Imports", content: "inspect.tsx → publisher.tsx" },
          { name: "Symbols", content: "positionValue()" },
        ]}
      />
    </div>
  );
}
export function Feedback() {
  const [count, setCount] = useState(0);
  const [percent, change] = useState(40);
  const [filled, fill] = useState(false);
  const [failed, fail] = useState(true);
  return (
    <div className="grid gap-4">
      <Alert tone="info">Sample notifications and progress controls</Alert>
      <Alert tone="warning">Demo coverage belongs to an earlier revision.</Alert>
      <div className="sample-row">
        <Button variant="outline" onClick={() => setCount(count + 1)}>
          Show toast
        </Button>
        {count > 0 && <Toast key={count} message="Demo notification" />}
        <Button variant="secondary" onClick={() => change(percent === 100 ? 0 : percent + 20)}>
          {percent === 100 ? "Reset" : "Advance"} progress
        </Button>
        <span className="type-meta">{percent}%</span>
      </div>
      <Progress label="Demo progress" value={percent} />
      <Skeleton className="w-2/3" />
      <Skeleton className="w-1/3" />
      <div className="field-grid">
        {filled ? (
          <Button variant="outline" onClick={() => fill(false)}>
            Remove demo item
          </Button>
        ) : (
          <StateMessage title="No files yet" kind="empty">
            <p>Try the populated state.</p>
            <Button variant="secondary" onClick={() => fill(true)}>
              <Plus size={15} />
              Add demo item
            </Button>
          </StateMessage>
        )}
        {failed ? (
          <StateMessage title="Sample error" kind="error">
            <p>The demo task was interrupted.</p>
            <Button variant="outline" onClick={() => fail(false)}>
              Retry
            </Button>
          </StateMessage>
        ) : (
          <div>
            <Alert tone="success">Demo recovered.</Alert>
            <Button variant="ghost" onClick={() => fail(true)}>
              Reset error
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
export function Overlays() {
  const [confirmed, setConfirmed] = useState(false);
  return (
    <>
      <div className="sample-row">
        <Dialog
          title="Component details"
          description="This is a sample dialog. Press Escape to return."
          trigger={<Button variant="outline">Open dialog</Button>}
        >
          <Input aria-label="Demo label" placeholder="Type a temporary label" />
        </Dialog>
        <Sheet
          title="Display options"
          description="Sample controls for the sheet layout."
          trigger={<Button variant="outline">Open sheet</Button>}
        >
          <Switch>Compact view</Switch>
        </Sheet>
        <Popover label="Source details" trigger={<Button variant="secondary">Popover</Button>}>
          Demo source · inspect.tsx, line 1
        </Popover>
        <Tooltip
          text="This label also appears on focus"
          trigger={<Button variant="ghost">Tooltip</Button>}
        />
        {confirmed ? (
          <Button variant="secondary" onClick={() => setConfirmed(false)}>
            Restore example
          </Button>
        ) : (
          <Confirmation
            trigger={
              <Button variant="destructive">
                <Trash2 size={16} />
                Remove example
              </Button>
            }
            title="Remove example?"
            description="Only this preview changes. No files will be deleted."
            confirmLabel="Remove"
            onConfirm={() => setConfirmed(true)}
          />
        )}
      </div>
      <p className="type-caption mt-3">
        Open the command palette with Ctrl K or the search button above.
      </p>
    </>
  );
}

export function Data() {
  return (
    <div className="grid gap-5">
      <div className="sample-row">
        <Avatar name="Demo User" />
        <Badge>Demo data</Badge>
        <Badge tone="info">TypeScript</Badge>
        <Status tone="success">Ready</Status>
        <Status tone="warning">Partial</Status>
        <Status tone="error">Failed</Status>
      </div>
      <ScrollArea label="Sample file metadata">
        <Table>
          <caption className="sr-only">Demo files</caption>
          <thead>
            <tr>
              <th>File</th>
              <th>Language</th>
              <th>Example status</th>
            </tr>
          </thead>
          <tbody>
            {demoFiles.map((file) => (
              <tr key={file.path}>
                <td>{file.path}</td>
                <td>TypeScript</td>
                <td>
                  <AnalysisBadge status="Complete" />
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </ScrollArea>
      <Separator />
      <Collapsible title="About the sample data">
        <p>The filenames come from the two-file demo. Status labels are illustrative.</p>
      </Collapsible>
    </div>
  );
}
export function Developer() {
  const hash = "fd2b49a6";
  return (
    <div className="grid gap-5">
      <div className="sample-row">
        <Badge>Demo</Badge>
        <RepositoryId owner="RajvardhanDewasi" name="TechGitEasy" />
        <BranchBadge name="main" />
        <CommitHash hash={hash} />
        <CopyButton label="Copy commit" value={hash} />
        <Language name="TypeScript" />
      </div>
      <div className="sample-row">
        <SourceLink href="#sample-source" file={demoFiles[0]!.path} line={1} />
        <AnalysisBadge status="Pending" />
        <AnalysisBadge status="Analyzing" />
        <AnalysisBadge status="Complete" />
        <AnalysisBadge status="Failed" />
      </div>
      <CodeBlock id="sample-source" code={demoFiles[0]!.source} file="inspect.tsx" />
    </div>
  );
}
const nodes: [NodeKind, string, NodeState][] = [
  ["directory", "src/domain", "Default"],
  ["file", "inspect.tsx", "Hovered"],
  ["function", "positionValue", "Selected"],
  ["class", "Portfolio", "Direct"],
  ["route", "GET /summary", "Indirect"],
  ["database", "Position", "Changed"],
  ["external", "market-data", "Unresolved"],
  ["test", "value.test.ts", "Inferred"],
  ["file", "login.ts", "Inactive"],
];
export function Graph() {
  return (
    <>
      <p className="type-support">
        Static examples · arrows point from a consumer to its dependency.
      </p>
      <div className="graph-grid">
        {nodes.map(([kind, name, state]) => (
          <GraphNode key={name} kind={kind} name={name} state={state} />
        ))}
      </div>
      <div className="edge-grid">
        <GraphEdge kind="import" label="IMPORTS" />
        <GraphEdge kind="call" label="CALLS" />
        <GraphEdge kind="request" label="REQUESTS" />
        <GraphEdge kind="data" label="READS_FROM" />
        <GraphEdge kind="coverage" label="COVERS" />
        <GraphEdge kind="path" label="Selected path" />
      </div>
    </>
  );
}
