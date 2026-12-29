import type { ViewId } from "../workspace/routes";
type Target = { name: string; text: string; ready?: string };
type Step = {
  title: string;
  text: string;
  view?: ViewId;
  query?: string;
  target?: string;
  ready?: string;
  result?: Target;
};
export const steps: readonly Step[] = [
  {
    title: "Welcome to TechGitEasy",
    text: "Follow one change through PaperTrade, a sample trading app. Explore the architecture, read the code and decide what to test. No account or setup needed.",
  },
  {
    title: "Repository overview",
    view: "overview",
    target: "overview",
    text: "PaperTrade pairs React with an Express API. These counts link to the actual files, functions and tests. Explore its TypeScript and TSX structure below.",
  },
  {
    title: "Architecture Explorer",
    view: "architecture",
    query: "?id=summary",
    target: "valuation",
    ready: ".react-flow__edge",
    text: "Nodes represent code. Arrows point to dependencies. Pan or zoom to explore, then select calculatePortfolioValue in the graph.",
    result: {
      name: "valuation",
      ready: "[data-tour=valuation][data-active=true]",
      text: "You selected calculatePortfolioValue. Follow the incoming arrow from getSummary, which calls it through the alias valueOf.",
    },
  },
  {
    title: "Code Explorer",
    view: "code",
    query: "?id=value&line=2",
    target: "source",
    ready: ".monaco-host[data-model] .view-line, .source-lines .line-focus",
    text: "Read lines 2–5 of calculatePortfolioValue. A missing position returns zero. Otherwise the function multiplies units by price without rounding.",
  },
  {
    title: "Simulate a change",
    view: "impact",
    target: "compare",
    text: "Select Compare snapshots to see a prepared edit. PaperTrade stays read-only.",
    result: {
      name: "change",
      text: "Compare the highlighted lines. Snapshot B rounds the result to cents. What happens to callers expecting a fractional value?",
    },
  },
  {
    title: "Impact analysis",
    view: "impact",
    target: "impact",
    ready: ".impact-map .react-flow__edge",
    text: "Trace incoming paths. getSummary calls directly, the controller depends on it indirectly and the UI link is inferred. Verify these leads before assuming a failure.",
  },
  {
    title: "Test intelligence",
    view: "tests",
    target: "tests",
    text: "Start with the direct portfolio test (High), then check the summary test (Medium). Expand Why this test to inspect the path. No tests have run.",
  },
  {
    title: "AI assistant",
    view: "assistant",
    target: "question",
    text: "Select the highlighted question about portfolio value. This predefined sample answer uses no Gemini quota.",
    result: {
      name: "answer",
      text: "Check the explanation against its sources. Select a citation to open the exact line, then continue the tour.",
    },
  },
  {
    title: "Documentation",
    view: "documentation",
    target: "documentation",
    text: "PaperTrade generates Markdown locally from the sample. Switch between Preview and Markdown, then use the download icon to export a copy.",
  },
  {
    title: "You traced a change",
    text: "You followed a calculation from source to callers, checked test evidence and found the documentation. Try the same workflow on your own repository.",
  },
];
