# TechGitEasy

**An AI-Assisted Codebase Intelligence and Change Impact Analysis Platform Using Semantic Dependency Graphs and Retrieval-Augmented Generation**

B.Tech capstone · Rajvardhan Dewasi · [Original specification](TechGitEasy_Specification.md)

> **Phase 15 · [Local verification and release decision](docs/PRODUCTION_READINESS.md).** Import public GitHub projects or local ZIPs, explore source and save snapshots without credentials. Optional accounts use [external setup](docs/ENVIRONMENT_SETUP.md). Open a small import for automatic local analysis or select Run analysis on a saved snapshot. Inspect symbols, calls and API evidence in Code Explorer and API Explorer. Choose Architecture to explore the local graph, focus nodes, inspect evidence and export a view. Dependency Explorer provides detailed queries. In Impact Analyzer, select a component or compare the current head with an earlier saved and analyzed snapshot. For ZIP comparisons use the same archive name. Trace a change on either side, inspect the evidence and export locally. Choose Code Quality for adjustable thresholds, maintenance candidates, source links and local reports. Open [Test Intelligence](docs/TEST_INTELLIGENCE.md) to review static cases, trace recommendations and import optional local coverage. Choose [Documentation & reports](docs/DOCUMENTATION.md) to edit a README, inspect diagrams or export a technical report. Imported repositories support local evidence search. See [optional Gemini setup](docs/GEMINI_SETUP.md) for reviewed sample questions. No deployment has been made.

## Review the design system

After starting development, open [the local component showcase](http://localhost:3000/design-system) or choose **Design system** in the home page footer. Search with Ctrl/Cmd+K. Try the theme controls, copy a token and inspect the example graph labels. Theme choice persists on this browser. The showcase returns 404 in production.

**Understand your codebase. Before you change it.**

Explore repository architecture, trace dependencies and understand the impact of every code change. This describes the intended product. Explore the sample below to see the evidence behind a proposed change.

## Run the demo

Use Node.js 24.x and npm in the repository root. Verified on Windows with Node 24.14.1 and npm 11.11.0. No environment file or external account is required.

```powershell
npm ci
npm run dev
```

Open [the home page](http://localhost:3000). Select a graph node or use **List**, then expand the summary. **Explore Demo** opens a four-view preview of PaperTrade. Try [the rounding edit](http://localhost:3000/#impact) or select a [sample question](http://localhost:3000/#assistant) and follow a citation.

The demo uses [ten hand-authored components](src/components/landing/sample.ts) from the [reference fixture](docs/REFERENCE_FIXTURE.md). The browser traces incoming dependencies, lists inferred links separately and identifies relevant sample tests. All source excerpts are inert. The conversation uses prewritten answers. No account, API key, repository download or AI call is involved.

For the separate parser demonstration, open [the worker sandbox](http://localhost:3000/sandbox) and choose **Run analysis**. The worker reads `portfolio.ts` and `summary.ts` as text. It finds the exported `positionValue` function and the import from `./portfolio`. Both sites are on line 1. The theme switch, cancel while running and rerun controls work locally. The sample is a small compatibility check separate from the planned PaperTrade evaluation.

## Explore the workspace

Choose **Open Workspace** in the public header or open [the dashboard](http://localhost:3000/workspace) in Guest Mode. Select [PaperTrade](http://localhost:3000/workspace/papertrade/overview) to explore eleven connected sample tools. The URL identifies the sample and view, so reloading a nested link preserves the selection. Returning to the dashboard clears it. The [import screen](http://localhost:3000/workspace/import) previews a public GitHub revision or extracts a ZIP in a browser worker. Try `RajvardhanDewasi/TriageDesk`, choose Preview, confirm the pinned revision and inspect the results. Select Save local repository to reopen after refresh. In Code Explorer use Ctrl+P for files, Ctrl+Shift+F for local text and Ctrl+Shift+O for the file outline. Use F12 or Ctrl+click for a definition, Alt+F12 to peek and Shift+F12 for references. Saved snapshots remember editor state in this browser. The [ingestion guide](docs/REPOSITORY_INGESTION.md) explains limits and exclusions.

### Try the evidence workflow

1. Open [Architecture](http://localhost:3000/workspace/papertrade/architecture) and select `calculatePortfolioValue` in the graph or its list. Open the [aliased call on line 7](http://localhost:3000/workspace/papertrade/code?v=A&id=summary&line=7) to inspect the evidence.
2. In [Impact Analysis](http://localhost:3000/workspace/papertrade/impact), follow a dependent to its supporting line. Compare [A and B](http://localhost:3000/workspace/papertrade/impact?compare=1) to see a rounding change and deleted fee test. Review the B checklist independently of the A evidence.
3. Open [Reports](http://localhost:3000/workspace/papertrade/reports) for Markdown, JSON or browser printing. The sample assistant answers six prewritten questions. No coverage or test execution is implied.

The workspace uses reviewed fixture relationships. The [frontend handoff](docs/FRONTEND_HANDOFF.md) documents each page, local state and boundaries for future integrations.

Use **Ctrl/Cmd+K** to search commands, **↑/↓** and **Enter** to run one, **Ctrl/Cmd+B** to toggle navigation, **?** for help and **Escape** to close an overlay. The browser remembers the theme and sidebar preference. PaperTrade stays in memory unless you save a copy.

### Optional persistence

In [Repositories](http://localhost:3000/workspace/repositories) choose **Save local copy**, review the browser storage notice and name your copy. Reload and open A or B to inspect the saved source. Generate a report and explicitly save it to the copy. Use **Settings** for counts, report downloads, cache controls and local erasure. A browser profile is a shared storage boundary.

[Sign in](http://localhost:3000/login) is optional. After [configuration](docs/ENVIRONMENT_SETUP.md), approve a separate PaperTrade label and summary or save and restore interface preferences. Complete public GitHub imports can also share an explicitly approved summary. ZIP files remain local. Signing in leaves guest data separate. Source files, reports and private paths remain on device. See [backend handoff](docs/BACKEND_HANDOFF.md) for API behavior, verification and limits.

## Development commands

| npm script | Purpose |
|---|---|
| `npm run dev` | Start local development with Turbopack |
| `npm run build` / `npm run start` | Build then serve the production application locally |
| `npm run lint` / `npm run lint:fix` | Check ESLint rules or apply supported fixes |
| `npm run typecheck` | Generate route types and run strict TypeScript checks |
| `npm run format` / `npm run format:check` | Write or verify Prettier formatting for implementation files |
| `npm run test` / `npm run test:watch` | Run Vitest once or watch for changes |
| `npm run test:e2e` | Run Playwright against a managed local server. See [browser setup](docs/TESTING.md). |

Generate and validate with `npm run prisma:generate` and `npm run prisma:validate`. The [setup guide](docs/ENVIRONMENT_SETUP.md) covers `db:deploy`, `db:migrate`, `db:check` and `db:studio`. Never run migrations against an unverified target.

See [installed versions](docs/DECISIONS.md), [directory guide](docs/ARCHITECTURE.md) and [environment template](.env.example). Use `npm ci` for a fresh checkout. Keep any future local secrets in an ignored `.env.local`.

## Three questions before changing code

A developer can read a calculation in isolation and still miss a screen that relies on it through an API. Running every test during every edit may be slow. Choosing tests by filename alone can miss indirect callers.

TechGitEasy lets a developer import a JS or TS project and ask **how it works**, **what an edit might affect** and **which tests to run first**. A local TypeScript worker identifies declarations and references. A directed graph connects them to the source lines that justify each answer. Following incoming links finds consumers of a change, even through several layers.

In the [PaperTrade example](docs/REFERENCE_FIXTURE.md), `getSummary` calls `calculatePortfolioValue`. A controller calls the service and handles `GET /portfolio`. A matching fetch suggests that `PortfolioCard` may depend on the response. The application shows that last step as an inference. Each result is a reason to inspect code. Only testing can establish how the program behaved in a given run.

## Core capabilities

- Import a local ZIP or a supported public GitHub revision. Keep private code on the device.
- Explore a grouped dependency graph, search symbols and open the exact definition or call site in a read-only viewer.
- Preview a hypothetical change or compare snapshots, retaining the old evidence for deleted functions.
- Explain cycles and complexity, prioritize Jest or Vitest files using static paths and optional per-test coverage, and export reproducible reports.
- Offer optional explanations for approved public example snippets after review. Analysis and reporting work with AI disabled.

**Research question** — At equal execution time, do function paths and prior per-test coverage help detect more regressions than file dependencies alone? [Evaluation design](docs/TESTING.md)

## Proposed architecture

| Where | Responsibilities and candidate tools |
|---|---|
| Browser | Next.js App Router, React, strict TypeScript, Tailwind CSS and shadcn/ui. React Flow and ELK for diagrams, Monaco for source. |
| Local workers | Browser ZIP reader, TypeScript compiler over a virtual file map, custom graph, search and comparison algorithms. Opt-in IndexedDB persistence. |
| Optional server | Node.js route handlers on Vercel Hobby. GitHub OAuth, stable auth adapter subject to review, Prisma and Neon PostgreSQL for approved metadata and budgets. Restricted Gemini proxy. |
| Development | Windows 11, Node 24.x target, npm, ESLint, Vitest, React Testing Library and Playwright. Install by phase. |

The target is ₹0 for personal, non-commercial use within free allowances. A visitor should be able to open the sample without credentials. No dedicated server or student laptop needs to stay online after deployment. [Costs and eligibility](docs/DEPLOYMENT.md) · [Technology decisions and sources](docs/DECISIONS.md)

## Delivery and reading guide

| Phases | Intended outcome |
|---|---|
| 0 | Requirements, architecture and expected graph documented |
| 1–4 | Foundation, accessible interface, storage and optional identity, repository import |
| 5–9 | Analyzer, graph, visualization, source navigation and change impact MVP |
| 10–13 | Restricted assistant, quality, test intelligence and documentation |
| 14 | Optional extensions reviewed separately |
| 15–17 | Evaluation, authorized deployment and academic defense |

Start with [progress](docs/PROGRESS.md), the [roadmap](docs/ROADMAP.md) and [working instructions](AGENTS.md). See the [product requirements](docs/PRD.md) for acceptance criteria, [design system](docs/DESIGN_SYSTEM.md) for interaction patterns and [architecture](docs/ARCHITECTURE.md) for data flow. The [data model](docs/DATABASE.md), [contracts](docs/API.md) and [algorithms](docs/ALGORITHMS.md) distinguish current interfaces from future work. See [semantic analysis](docs/SEMANTIC_ANALYSIS.md), [measured results](docs/ANALYSIS_EVALUATION.md) and the [graph handoff](docs/GRAPH_ENGINE_HANDOFF.md). See [Phase 7 inputs](docs/GRAPH_VISUALIZATION_HANDOFF.md). See the [code explorer handoff](docs/CODE_EXPLORER_HANDOFF.md). See [Phase 9 inputs](docs/IMPACT_ANALYSIS_HANDOFF.md). See [Phase 10 inputs](docs/AI_ASSISTANT_HANDOFF.md). See [Phase 12 inputs](docs/TEST_INTELLIGENCE_HANDOFF.md). See [Phase 13 inputs](docs/DOCUMENTATION_ENGINE_HANDOFF.md). See the [core feature audit](docs/CORE_FEATURE_AUDIT.md) for current limitations. See [advanced tools](docs/ADVANCED_TOOLS.md) for public PR review, version history, incremental indexing, architecture rules, onboarding, static flow and repository comparison.
