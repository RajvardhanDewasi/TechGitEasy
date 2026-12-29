import { Tabs } from "radix-ui";
import { GraphNode, GraphEdge } from "@/components/graph";
import { Logo } from "@/components/logo";
import { ArrowUpRight } from "lucide-react";
import { components, edges } from "./snapshot";
import { ImpactPath, ImpactEvidence } from "./evidence";

const features = [
  {
    name: "Architecture Visualization",
    description: "Explore how files, functions and modules connect across your project.",
    example: (
      <div className="feature-network">
        <GraphNode name="publisher.tsx" kind="file" />
        <GraphEdge kind="request" label="IMPORTS" />
        <GraphNode name="documents.ts" kind="file" />
        <GraphEdge kind="call" label="IMPORTS" />
        <GraphNode name="trace.ts" kind="function" />
      </div>
    ),
  },
  {
    name: "Dependency Intelligence",
    description: "Follow imports, function calls and relationships across your codebase.",
    example: (
      <div className="mini-links">
        {edges
          .filter((e) => e.from === "trace")
          .map((edge) => (
            <div key={edge.to}>
              <b>trace.ts · L{edge.line}</b>
              <GraphEdge kind="call" label="IMPORTS" />
              <code>{components[edge.to].name}</code>
              <p>{edge.reason}</p>
            </div>
          ))}
      </div>
    ),
  },
  {
    name: "Change Impact Analysis",
    description: "Discover which components may be affected before modifying a function.",
    example: (
      <>
        <ImpactPath changed />
        <a href="#impact">
          Simulate a change <ArrowUpRight size={16} />
        </a>
      </>
    ),
  },
  {
    name: "Local Code Assistant",
    description:
      "Search repository files, symbols and dependency paths without uploading code.",
    example: (
      <div className="feature-reply">
        <Logo variant="mark" />
        <h3>Dependencies of trace.ts</h3>
        <p>{components.trace.kind}</p>
        <code>{components.trace.code.split("\n")[0]}</code>
        <a href="#assistant">
          Explore evidence <ArrowUpRight size={16} />
        </a>
      </div>
    ),
  },
  {
    name: "Test Intelligence",
    description: "Identify tests related to your changes and understand why they matter.",
    example: <ImpactEvidence id="network" testsOnly />,
  },
  {
    name: "Code Quality",
    description: "Explore complexity, circular dependencies and maintenance issues.",
    example: (
      <div className="feature-reply">
        <h3>Quality analysis</h3>
        <p>Review complexity, duplication and coupling in imported code.</p>
        <pre>
          <code>{components.quality.code}</code>
        </pre>
      </div>
    ),
  },
];
export default function FeatureShowcase() {
  return (
    <Tabs.Root defaultValue={features[0]!.name} orientation="vertical" className="feature-grid">
      <Tabs.List aria-label="Core capabilities">
        {features.map(({ name, description }, i) => (
          <Tabs.Trigger value={name} key={name}>
            <span>0{i + 1}</span>
            <span>
              {name}
              <span>{description}</span>
            </span>
          </Tabs.Trigger>
        ))}
      </Tabs.List>
      <div className="feature-display">
        <div className="mono-label">TechGitEasy · precomputed modules</div>
        {features.map(({ name, example, description }) => (
          <Tabs.Content value={name} key={name}>
            <p className="feature-caption">{description}</p>
            {example}
          </Tabs.Content>
        ))}
      </div>
    </Tabs.Root>
  );
}
