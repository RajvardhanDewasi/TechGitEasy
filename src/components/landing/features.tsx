import { Tabs } from "radix-ui";
import { GraphNode, GraphEdge } from "@/components/graph";
import { Logo } from "@/components/logo";
import { ArrowUpRight } from "lucide-react";
import { components, edges } from "./sample";
import { ImpactPath, ImpactEvidence } from "./evidence";

const features = [
  {
    name: "Architecture Visualization",
    description: "Explore how files, functions and modules connect across your project.",
    example: (
      <div className="feature-network">
        <GraphNode name="GET /portfolio" kind="route" />
        <GraphEdge kind="request" label="HANDLED_BY" />
        <GraphNode name="controller.ts" kind="file" />
        <GraphEdge kind="call" label="CALLS" />
        <GraphNode name="getSummary()" kind="function" />
      </div>
    ),
  },
  {
    name: "Dependency Intelligence",
    description: "Follow imports, function calls and relationships across your codebase.",
    example: (
      <div className="mini-links">
        {edges
          .filter((e) => e.from === "summary")
          .map((edge) => (
            <div key={edge.to}>
              <b>summary.ts · L{edge.line}</b>
              <GraphEdge kind="call" label="CALLS" />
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
    name: "AI Code Assistant",
    description:
      "Ask questions about your repository and explore source-grounded explanations.",
    example: (
      <div className="feature-reply">
        <Logo variant="mark" />
        <h3>How is value calculated?</h3>
        <p>The function multiplies units by price.</p>
        <code>portfolio.ts · L4</code>
        <a href="#assistant">
          See prewritten answers <ArrowUpRight size={16} />
        </a>
      </div>
    ),
  },
  {
    name: "Test Intelligence",
    description: "Identify tests related to your changes and understand why they matter.",
    example: <ImpactEvidence id="value" testsOnly />,
  },
  {
    name: "Code Quality",
    description: "Explore complexity, circular dependencies and maintenance issues.",
    example: (
      <div className="feature-reply">
        <code>calculatePortfolioValue()</code>
        <h3>Complexity · 2</h3>
        <p>One starting path plus one branch in the sample.</p>
        <pre>
          <code>{components.value.code.split("\n")[2]}</code>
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
        <div className="mono-label">Interactive preview · PaperTrade example</div>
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
