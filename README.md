# TechGitEasy

**Explore a JavaScript or TypeScript repository, trace the callers of a symbol, and choose regression tests before changing it.** TechGitEasy builds a dependency graph in your browser and links each supported relationship back to source.

[Open workspace](https://techgiteasy.vercel.app/workspace) · [Analyze a repository](https://techgiteasy.vercel.app/workspace/import) · [Run locally](#run-locally)

[![TechGitEasy architecture showing the graph engine and its consumers](docs/screenshots/architecture.png)](https://techgiteasy.vercel.app/#architecture)

## Read the architecture

The homepage visualizes **10 real modules and 9 selected imports**. Two files in this view import [network.ts](src/analysis/graph/network.ts) directly. Four more reach it indirectly. Two of the six are tests. Select a module to recompute the paths or switch to the keyboard-accessible list.

One path runs from the inspector through the impact workspace and its analysis job to graph traversal.

`inspect.tsx → review.tsx → job.ts → trace.ts → network.ts`

This curated graph includes public module outlines and import locations. It excludes function bodies and requires no GitHub or AI requests. Run `npm run architecture` to regenerate it and `npm run architecture -- --check` to verify it. [Generation rules](docs/ARCHITECTURE.md#production-workspace-and-homepage)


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
| Where does a request go? | **API Explorer** under Explore links supported Express and Next.js routes to handlers and source locations. |
| How do I review the design? | **Execution flow** traces static branches. **Architecture rules** check dependencies and boundaries. |

**Editor shortcuts** — `Ctrl+P` finds files, `Ctrl+Shift+F` searches the repository, `F12` opens a definition and `Shift+F12` finds references. Use `Ctrl+K` for workspace commands.

## Workspace preferences

Open **Settings** and search by control name or use a section link such as `/workspace/settings#editor` or `/workspace/settings#graph`. Browser preferences apply immediately. Signed-in users can save or restore preferences explicitly from Profile. Storage separates local cache cleanup from account deletion.

**Temporarily disabled** · Code Quality, Documentation Generator and Reports. Saved data is retained. Architecture, impact analysis and test selection keep their own exports.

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
    G --> R[Impact and test analysis]
    R --> D[Tool-specific exports]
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
| [Optional services](src/server) | Node.js route handlers, NextAuth GitHub OAuth, Prisma 7, PostgreSQL for optional accounts and metadata |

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
- The local assistant ranks source and graph evidence on device. Gemini generation is unavailable. [Privacy and activation constraints](docs/GEMINI_SETUP.md)

## Technical references

[Semantic index](docs/SEMANTIC_ANALYSIS.md) · [API contracts](docs/API.md) · [Storage](docs/DATABASE.md) · [Test intelligence](docs/TEST_INTELLIGENCE.md) · [Advanced tools](docs/ADVANCED_TOOLS.md) · [Vercel setup](docs/VERCEL_SETUP.md)

Developed by **Rajvardhan Dewasi** as a B.Tech capstone. [Project specification](TechGitEasy_Specification.md)
