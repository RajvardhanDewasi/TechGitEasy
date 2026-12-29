# TechGitEasy

**Explore a JavaScript or TypeScript repository, trace the callers of a symbol, and choose regression tests before changing it.** TechGitEasy builds a dependency graph in your browser and links each supported relationship back to source.

[Open workspace](https://techgiteasy.vercel.app/workspace) · [Try PaperTrade](https://techgiteasy.vercel.app/workspace/papertrade/overview) · [Import a repository](https://techgiteasy.vercel.app/workspace/import) · [Run locally](#run-locally)

Choose **Take Interactive Tour** on the home page or **Help → Start Product Tour** in the workspace. Follow a PaperTrade valuation change from the graph to its tests, check a cited offline answer and export Markdown. Use Tab to reach highlighted actions, the arrow keys in the guide to move between steps, and Escape to return to your workspace.

[![PaperTrade function graph with getSummary selected and its incoming and outgoing calls in the inspector](docs/screenshots/architecture.png)](https://techgiteasy.vercel.app/workspace/papertrade/architecture?v=A&id=summary)

*PaperTrade, snapshot A. Select a function to inspect callers, open its definition, or trace the potential impact of a change. All screenshots use this bundled, hand-authored example.*

## First investigation

Suppose you need to change how a portfolio is valued. Which endpoint consumes the result, and which tests should you review?

1. Open [Dependencies](https://techgiteasy.vercel.app/workspace/papertrade/dependencies). Select **calculatePortfolioValue**, choose **Incoming**, and set the path endpoint to **GET /portfolio**.
2. Follow the three edges below. The controller calls `getSummary`, which calls `calculatePortfolioValue` at [src/services/summary.ts, line 7](https://techgiteasy.vercel.app/workspace/papertrade/code?v=A&id=summary&line=7).
3. Open [Impact Analysis](https://techgiteasy.vercel.app/workspace/papertrade/impact). Select **getSummary** to inspect the evidence path. Review the suggested tests and unresolved sites before deciding what to run.

```text
GET /portfolio
  └─ HANDLED_BY → portfolioController
                    └─ CALLS → getSummary
                                 └─ CALLS → calculatePortfolioValue
```

<details>
<summary>View the dependency path and source locations</summary>

![Dependency Explorer showing each step from GET /portfolio to calculatePortfolioValue](docs/screenshots/dependencies.png)

</details>

![Impact Analysis showing direct and indirect consumers, the inferred UI connection, and candidate tests](docs/screenshots/impact.png)

The sample shows **2 direct**, **3 indirect** and **1 inferred** consumer. The inferred UI connection needs manual review. A path identifies a reason to investigate, not a guarantee of breakage.

## Analyze your own project

Open [Import Repository](https://techgiteasy.vercel.app/workspace/import) and choose a source. Guest mode requires no account, database or AI key.

| Source | Input | What happens |
|---|---|---|
| Public GitHub | `https://github.com/owner/repository` | Preview the repository, select a revision and fetch supported files directly from GitHub. |
| Local ZIP | An archive containing JS, JSX, TS or TSX | Inspect a private project on-device. Choose **Explore in memory** or explicitly save a local snapshot. |
| Public pull request | `https://github.com/owner/repository/pull/123` | Compare the immutable merge base and head, including public forks. The integration is read-only. |

After import, open a tool from the workspace sidebar. If automatic analysis is unavailable, choose **Run analysis**. For a ZIP comparison, import the revised project under the same archive name and save another snapshot.

| Question | Tool and evidence |
|---|---|
| Where is this symbol defined or used? | **Code Explorer** provides read-only Monaco tabs, definitions, references, call sites and repository search. |
| Why do these modules depend on each other? | **Architecture** and **Dependencies** show directed edges, shortest paths, cycles and source sites. |
| What changed between two versions? | **Impact Analysis** compares declarations and source ranges. **Time Machine** compares nodes, edges, complexity and cycles. |
| What should I test? | **Test Intelligence** combines Jest/Vitest discovery, static references and optional Istanbul or LCOV evidence. |
| Where should I focus a review? | **Code Quality** and **Architecture rules** flag complexity, coupling, duplication candidates and boundary violations. |
| How do I explain the design? | **Execution flow** traces static branches. **Documentation & reports** produces editable Markdown, Mermaid diagrams and downloadable reports. |

**Editor shortcuts** — `Ctrl+P` finds files, `Ctrl+Shift+F` searches the repository, `F12` opens a definition and `Shift+F12` finds references. Use `Ctrl+K` for workspace commands.

## Architecture

```mermaid
flowchart LR
  GH[Public GitHub revision] --> I
  ZIP[Local ZIP] --> I
  subgraph Browser
    I[Validate and filter] --> S[Snapshot and file hashes]
    S --> T[TypeScript compiler and semantic index]
    T --> G[Directed dependency graph]
    G --> UI[React Flow and Monaco]
    G --> R[Impact, quality and test analysis]
    R --> D[Local reports and exports]
    S -. Explicit save .-> DB[(IndexedDB)]
  end
```

| Layer | Implementation |
|---|---|
| Interface | Next.js 16 App Router, React 19, TypeScript, Tailwind CSS, Radix UI, React Flow, Dagre and Monaco |
| [Ingestion](src/ingestion) | Bounded archive expansion, path validation, public revision retrieval and content hashing |
| [Analysis](src/analysis) | TypeScript Compiler API, symbol resolution, graph construction, reverse reachability and structural comparison |
| [Execution](src/workers) | Web Workers for parsing, layout, traversal, search and report generation |
| [Persistence](src/storage) | Dexie and IndexedDB, partitioned by workspace, repository and snapshot |
| [Optional services](src/server) | Node.js route handlers, NextAuth GitHub OAuth, Prisma 7, PostgreSQL and Google Gen AI |

The graph keeps source locations and separates runtime, type-only and inferred edges. Reverse breadth-first search retains shortest evidence paths. Tarjan’s algorithm identifies strongly connected components, and PageRank highlights central modules. Compatible snapshots reuse unchanged declaration metadata while rebuilding semantic links. See [architecture](docs/ARCHITECTURE.md) and [algorithms](docs/ALGORITHMS.md).

## Measurements and limits

### Public repository snapshots

Recorded in production-mode Chrome against the pinned revisions below. **Graph time** covers graph construction only. It excludes network access, parsing and rendering. These are individual observations, not latency guarantees.

| Repository | Accepted files | Nodes | Edges | Unresolved sites | Graph time |
|---|---:|---:|---:|---:|---:|
| [p-limit · a8a6fbe](https://github.com/sindresorhus/p-limit/tree/a8a6fbec4e0e866d6d779b10889bb4f5567e70eb) | 11 | 533 | 626 | 391 | 5.4 ms |
| [TriageDesk · 38f6ca4](https://github.com/RajvardhanDewasi/TriageDesk/tree/38f6ca41d37bf6c739955a2af5e1757287d494c7) | 129 | 2,513 | 3,215 | 2,243 | 16.8 ms |

Unresolved sites remain visible. Computed imports, dynamic dispatch and incomplete framework context can leave gaps in the graph. [Measurement record](docs/PRODUCTION_READINESS.md)

### Regression selection pilot

Across **3 labeled edits** with **14 possible edit–test pairs**, file imports selected 11 pairs. Function-level evidence selected 6. Both methods retrieved all 6 labeled relevant pairs. The reduction relative to selecting every pair was **21.4%** and **57.1%**, respectively. This small fixture measures relevance, not fault detection. Run the full suite when evidence is incomplete. [Evaluation method and limitations](docs/ANALYSIS_EVALUATION.md)

### Browser budgets

| ZIP size | Expanded size | Archive entries | Accepted files | Per file | Visible graph nodes |
|---:|---:|---:|---:|---:|---:|
| 25 MB | 50 MB | 5,000 | 500 | 500 KB | 300 |

The graph display limit does not truncate the underlying analysis. Inputs above **4 million source characters** fall back to syntax-only mode. See [import rules](docs/REPOSITORY_INGESTION.md) and [engine limits](src/analysis/semantic/engine.ts).

## Run locally

Install **Node.js 24.x** with npm, then run the following commands in a terminal.

```bash
git clone https://github.com/RajvardhanDewasi/TechGitEasy.git
cd TechGitEasy
npm ci
npm run dev
```

Open [localhost:3000/workspace](http://localhost:3000/workspace). Installation generates Prisma Client. Guest mode does not require an environment file or a database migration.

| Command | Purpose |
|---|---|
| `npm run lint` · `npm run typecheck` · `npm run format:check` | Check code quality, types and formatting |
| `npm test` | Run Vitest unit and integration tests with a disposable database |
| `npx playwright install chromium` | Install the browser for the first end-to-end run |
| `npm run test:e2e` | Run Playwright against a local server |
| `npm run build` · `npm start` | Build and serve the production application |

The [navigation release](https://github.com/RajvardhanDewasi/TechGitEasy/commit/124eb389ed90f8d410e4bc20d611d3413f246382) passed **113 unit and integration tests** and **46 local production browser scenarios**. See [testing](docs/TESTING.md) for environment switches and optional public import checks.

## Privacy and optional integrations

- Imported code is parsed as data. TechGitEasy does not install project dependencies, execute scripts or run imported tests.
- Saved snapshots live in the current browser profile and origin. Clearing site data can remove them. Review exports for identifying paths and symbols before sharing.
- GitHub imports contact GitHub. Optional account sync stores approved metadata separately from local source. [Account setup](docs/ENVIRONMENT_SETUP.md)
- AI is disabled by default. Imported projects use local retrieval. Live Gemini access is restricted to eligible authenticated users and reviewed public sample excerpts with explicit consent. [Gemini safeguards](docs/GEMINI_SETUP.md)

## Technical references

[Semantic index](docs/SEMANTIC_ANALYSIS.md) · [API contracts](docs/API.md) · [Storage](docs/DATABASE.md) · [Test intelligence](docs/TEST_INTELLIGENCE.md) · [Advanced tools](docs/ADVANCED_TOOLS.md) · [Report generation](docs/DOCUMENTATION.md) · [Vercel setup](docs/VERCEL_SETUP.md)

Developed by **Rajvardhan Dewasi** as a B.Tech capstone. [Project specification](TechGitEasy_Specification.md)
