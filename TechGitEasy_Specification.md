# TechGitEasy
## Codebase exploration, change impact analysis and regression test recommendations for JavaScript and TypeScript

**B.Tech capstone proposal and implementation guide · Rajvardhan Dewasi · Version 1.0**

**Status** — Proposed system for a solo developer. All examples are illustrative. Limits below are starting design choices. No performance or cost results have been measured.

## 1. Abstract

A small change in a shared function can affect several screens, API endpoints and tests. A developer reading one file sees what the function does, but finding every place that depends on it takes additional work. TechGitEasy will help developers answer three questions. What does this code do? What might change if I edit it? Which tests should I run first?

TechGitEasy will analyze JavaScript and TypeScript source files in the browser. It will build a graph linking files, functions, API routes and tests. Developers can follow a relationship to the exact line of source code that supports it. They can select a function before editing or compare two versions after editing. The system will report potential consequences and rank related test files. Optional Gemini explanations will use selected, approved snippets from public code. Core analysis will continue when AI is unavailable.

The capstone will investigate whether function-level analysis plus test coverage can improve test prioritization compared with file-level dependency analysis. A public demonstration will run on Vercel with no always-on application server. The design targets ₹0 for personal, non-commercial use within free allowances.

## 2. What the user experiences

A developer opens a paper trading project and searches for **calculatePortfolioValue**. The overview shows two callers and a test. Selecting the function opens its implementation beside a dependency diagram. The developer chooses **Analyze impact** and sees the following evidence.

| Item | Why it appears | Suggested action |
|---|---|---|
| getSummary | Calls calculatePortfolioValue directly | Inspect rounding and empty positions |
| GET /portfolio | Its handler calls getSummary | Check the response format |
| PortfolioCard | A literal fetch path matches the route | Verify that both use the same API base URL |
| portfolio.test.ts | A prior test run covered the function | Run early and check decimal values |
| login.test.ts | No connection found | Keep in the full regression run |

The graph labels the frontend connection as inferred. Matching URL text alone cannot establish what ran in production. Clicking a row opens the supporting file and highlights the relevant lines. Switching to **Compare versions** shows a rounding change and any references that existed only before the edit. The user exports a report containing the two version IDs, changed symbols, evidence paths, test priorities and unresolved links.

### Users and scope

- A student explores unfamiliar code before a viva or team handover.
- A developer checks the consequences of an edit before opening a pull request.
- A reviewer examines changed functions and decides which tests to run first.
- The first release covers one repository at a time, JS/JSX/TS/TSX, common ES imports, straightforward Express routes and Jest or Vitest test files. Clearly report unsupported patterns.
- Defer arbitrary code execution, automatic merges, cross-repository graphs and general runtime tracing. Use a trusted local test environment for evaluation.

## 3. System design

| Component | Implementation | Responsibility |
|---|---|---|
| Web client | Next.js App Router, TypeScript, Tailwind and shadcn/ui | Import, navigation, results, accessibility and settings |
| Analysis worker | Web Worker, TypeScript compiler with an in-memory file system | Parse, resolve, build graph, compare and rank |
| Explorer | React Flow, ELK layout worker and Monaco Editor | Grouped diagrams, searchable lists and highlighted source |
| Local storage | IndexedDB | Snapshots, graph, local answers and preferences |
| Server | Next.js route handlers on Vercel | Session checks, optional public GitHub metadata and Gemini proxy |
| Account layer | Auth.js, GitHub OAuth, Prisma and Neon PostgreSQL | Optional saved summaries, ownership and atomic AI budgets |
| AI | Configurable Gemini text model with verified free access | Explain approved context and draft documentation |

**Deployment shortcut.** Ship local ZIP import and a bundled demonstration repository first. They should work without account setup, database credentials or an AI key. Add accounts and server routes behind configuration flags. The public demo can remain usable even when these integrations are disabled.

### Data boundaries

1. A local ZIP is opened on the user's device. Its contents stay in memory unless the user saves a local copy. Publish no uploaded source through public URLs.
2. For a public GitHub URL, resolve owner, repository and ref to a commit. Use browser-accessible GitHub API requests for the tree and selected file contents. Check truncation and rate limits. If the tree is incomplete, the browser cannot fetch the archive or quota is exhausted, offer local ZIP import. Avoid proxying entire archives through Vercel.
3. Keep raw source, paths, symbol names and detailed graphs out of cloud summaries by default. Saving a summary synchronizes only approved metadata. Reopening on another device may require reimporting the matching version.
4. Local and private uploads use local analysis only. For public repositories, the user reviews snippets before sending them to Gemini. Disable AI for the local workspace even if a filename looks public.
5. Clear in-memory source on close. Offer **Forget local copy** and **Delete cloud summary** separately. Warn that browser storage can be cleared or evicted.

## 4. Analysis engine

### 4.1 Import and preprocessing

Start with limits of 25 MB compressed, 50 MB total expanded content, 500 source files and 500 KB per source file. Enforce expanded limits while reading, including ignored entries. Bound entry count and extraction time. Reject absolute paths, parent traversal, duplicate normalized paths, symlinks and nested archives. Skip binary data, credentials, environment files, vendor folders, generated bundles, build artifacts and dependencies. Show skipped counts and reasons.

Normalize separators, decode text, assign an import ID and hash file contents. Use the commit SHA when available and a deterministic manifest hash for ZIP snapshots. Never install dependencies, execute project scripts or load repository-supplied plugins. Progress events carry the job ID, stage, completed count and total. Cancel terminates the worker. Discard stale messages and incomplete indexes.

### 4.2 Parse and resolve symbols

Build a virtual file map from accepted files. Load the compiler only inside the worker. Implement a compiler host that reads the map and bundled type declarations. Read a safe subset of tsconfig settings including JSX, baseUrl and paths. Skip remote extensions and plugins. Resolve project-relative imports, aliases, index files, default exports, renamed imports and re-exports. Mark unavailable package types as external or unresolved.

Walk the abstract syntax tree to collect declarations, arrow functions, methods, exports, calls, JSX components and route registrations. Use the type checker to follow aliases and resolve call targets. Record start and end offsets plus one-based line numbers. A declaration ID combines snapshot, normalized path, enclosing scope, name and declaration position. Match versions separately by qualified name, path and syntax fingerprint. Never merge functions solely because their names match.

When type information is incomplete, preserve valid file-level links and identify missing targets. Label computed imports, dynamic dispatch, callbacks and framework conventions as uncertain where appropriate. If full compilation exceeds device limits, offer syntax-only mode and disable claims of precise call resolution.

### 4.3 Graph model and algorithms

| From | Relationship | To | Evidence |
|---|---|---|---|
| File | DEFINES | Symbol | Declaration span |
| File | IMPORTS | File or external package | Import specifier |
| Caller | CALLS | Callee | Resolved call site |
| Route | HANDLED_BY | Function | Router registration |
| Component | REQUESTS | Route | Matching method and URL, typically inferred |
| Test file | COVERS | Symbol | Matching per-test coverage record |
| Function | READS or WRITES | Data model | Recognized ORM operation, marked inferred |

Store outgoing and incoming adjacency lists. Each link carries source span, rule, snapshot and evidence class. Keep observed coverage, resolved source references and inferred links distinct. Show unresolved targets in a diagnostics list. Treat imports used only for types separately from runtime calls.

- **Reverse breadth-first search** finds dependents from a selected symbol. Keep a visited set and predecessor records to reconstruct shortest evidence paths. A traversal takes O(V + E) in the worst case for V nodes and E edges.
- **Tarjan's algorithm** groups mutually dependent modules. Report components with multiple members and genuine self-loops. Collapse cycles before applying a topological layout.
- **Search** indexes filenames, qualified names and source terms. Rank exact matches first, then keyword matches and nearby graph nodes. PageRank may be added for exploration. Importance is not a failure probability.
- **Framework adapters** recognize literal Express routes, router prefixes, Next.js route files, fetch calls and common Prisma model operations. Add one adapter at a time with fixtures for unsupported cases.

### 4.4 Change impact analysis

Support a hypothetical selection and a two-snapshot comparison. Compare file hashes first. Map changed lines to enclosing declarations on both sides. Keep deleted functions in the old graph and added functions in the new one. Mark ambiguous renames for review. Distinguish a comment edit from a signature or implementation change. Report module-level edits that fall outside a function.

For each changed symbol, traverse incoming semantic links. Use module dependencies as a separate fallback for unresolved references. Collect affected callers, handlers, UI consumers and tests. Keep structural containment out of the main propagation path so a change to one function does not automatically flag every sibling.

    for each relevant snapshot:
        start a queue with changed symbols at distance zero
        while queue has items:
            visit each incoming reference once per traversal
            record its evidence and predecessor
            enqueue unseen dependents
    merge results by cross-version identity
    display direct, indirect, inferred and unresolved findings separately

Show the shortest path, evidence locations and version for every finding. Let users expand longer paths. If depth or result limits are reached, mark the report partial. Do not infer that an unlisted component is safe to ignore.

### 4.5 Test recommendations

Discover test files from naming conventions and recognized test declarations. Start with import and call paths. Offer optional import of a local coverage manifest keyed by commit, test file and covered source ranges. Aggregate project coverage cannot tell which individual test ran a line. Generate test-specific evidence through isolated runs or an instrumented runner on trusted local projects.

Rank files in this order, breaking ties by shortest dependency path and then file path.

1. Matching per-test coverage intersects the changed symbol.
2. A test directly calls the changed symbol.
3. An indirect resolved path connects the test to a changed symbol.
4. Only a file import or inferred route connects them.

Flag stale coverage and exclude it from the highest priority. Use the previous matching snapshot for deleted code. Recommend the full suite for configuration or dependency changes, missing evidence and final verification. Export a checklist so developers can run tests in their own environment.

### 4.6 Code quality and documentation

Compute per-function complexity using a documented rule, starting at one and adding branches for conditions, loops, non-default cases, catches and ternaries. Count nested functions separately. Report file size, long functions, incoming and outgoing dependencies and cycles. Treat unused exports as candidates because a framework can load them by convention. Add normalized token matching for duplicate blocks later.

Create a deterministic Markdown report from project statistics, entry points, API lists, cycles, impacted paths and test evidence. Include analysis mode, snapshot, skipped files and unresolved counts. Provide print-to-PDF styles. Gemini can optionally turn selected sections into prose. Keep source-derived facts visible beside generated text.

## 5. AI assistant and usage controls

Start with local keyword search and graph traversal. Embeddings and a separate vector database are optional experiments. For a question about login, retrieve the matching route, handler and nearby service calls. Remove duplicate blocks, rank evidence and fit the best sections into the context budget. Assign each snippet a reference such as S1 and keep a local mapping to its immutable file version and lines.

The server asks Gemini to answer only from the supplied excerpts, identify missing information and reference snippet IDs. Treat code and comments as untrusted data. Give the model no tools, shell access or credentials. Reject unknown reference IDs and render answers as sanitized text. A valid reference proves the snippet exists, not that it supports the claim. Show the evidence for inspection.

| Action | Intended external requests |
|---|---:|
| Import, parse, search, graph, compare and recommend tests | 0 Gemini calls |
| Repeat a locally cached explanation for the same version | 0 |
| Explain a selected public function or ask one question | At most 1 per submission |
| Generate structural documentation | 0 |
| Add an AI summary to one section | At most 1 per explicit request |

**Budget policy.** Use a dedicated unbilled project. Check the actual project and model in Google AI Studio. Disable generation if no verified quota is configured. Start at five calls per signed-in user per day, two per minute, up to 8,000 input tokens including instructions and 800 output tokens. Apply a global daily ceiling of 80% of the verified allowance and enforce model-level minute and token limits too. Lower these values as needed. These are application settings, not Google allowances.

Reserve quota atomically before calling the model. Use unique request IDs to prevent duplicate submissions. Align daily counters with midnight in America/Los_Angeles. Count attempted outbound calls conservatively, turn off automatic retries and honor provider backoff. Show remaining allowance and reset time. At exhaustion, return a local search result with a clear message. Cache answers locally by snapshot, context hash, exact question, prompt version and model. Never share caches between users.

**Privacy.** Keep the API key server-side. Require signed-in access and explicit confirmation of eligible public, non-sensitive content. Limit the server to approved public demo repositories initially and verify requested excerpts against the approved snapshot. Do not rely on a client-supplied public flag. Avoid logging prompts or code. Restrict access according to current provider age, region and data-use terms. Keep general audience demos local-only if eligibility cannot be established.

## 6. User interface

| Screen | Primary action | Essential feedback |
|---|---|---|
| Home and dashboard | Try sample or reopen workspace | Mark local-only sessions and missing source |
| Import | Choose ZIP or public repository | Validate limits, show progress and cancel |
| Overview | Inspect language, entry points and counts | Show scope and unresolved items |
| Graph | Expand a module or isolate a function | Legend, incoming/outgoing toggle and path list |
| Source | Search symbols and jump to references | Read-only editor, breadcrumbs and line highlights |
| Impact | Select symbol or compare versions | Before/after evidence and partial-result warnings |
| Tests | Filter by priority | Justification, coverage age and full-suite reminder |
| Assistant | Review excerpts and submit question | Source links, quota and local fallback |
| Quality and reports | Inspect findings and export | Method, thresholds and version |
| Settings | Manage storage and AI preferences | Separate local and cloud deletion |

Use a keyboard-accessible file tree, central canvas or editor and a collapsible evidence panel. Offer a list equivalent for every graph action. Provide light and dark themes, visible focus, text labels alongside colors and reduced motion. Group large graphs and initially render at most 300 visible nodes. Keep the complete analysis separate from the display limit.

## 7. Implementation contracts

### Suggested source layout

| Path | Responsibility |
|---|---|
| src/app/ | Pages, layouts and server route handlers |
| src/features/ | Import, graph, source, impact, tests, assistant and reports |
| src/workers/ | Worker entry points, progress messages and cancellation |
| src/analysis/ | Virtual files, parser, resolver, graph, diff and ranking |
| src/storage/ | IndexedDB schema, migrations and cache invalidation |
| src/server/ | Auth, database, quota checks and Gemini adapter |
| prisma/ | Optional cloud schema and migrations |
| tests/fixtures/ | Small, controlled repositories and expected results |
| docs/ | Decisions, evaluation records, deployment and progress |

### Data model

| Store | Essential fields and rules |
|---|---|
| Local snapshots | id, repositoryKey, commitOrHash, parserVersion, settingsHash, createdAt, status |
| Local files | snapshotId, path, contentHash, language, source, skipReason. Unique per snapshot and path |
| Local symbols | id, fileId, qualifiedName, kind, signature, start, end |
| Local edges | snapshotId, fromId, toId, relation, evidenceClass, fileId, span |
| Local coverage | snapshotId, testPath, sourcePath, coveredRanges, runner |
| Local reports | baseId, headId, changedIds, paths, warnings and analysisVersion |
| Cloud users and sessions | Auth.js account, user and session records according to the selected adapter |
| Cloud projects | id, ownerId, userApprovedLabel, createdAt. Enforce ownership in all reads and writes |
| Cloud summaries | projectId, snapshotHash, aggregateCounts, createdAt. No raw source |
| Cloud usage | scope, model, windowStart, counterType, used. Unique composite key per window |
| Cloud requests | userId, requestId, state, createdAt. Unique per user and request |

### Interfaces

- Worker inputs — IMPORT, ANALYZE, QUERY_SYMBOL, TRACE_IMPACT, COMPARE, EXPORT and CANCEL. Include job ID and snapshot ID. Send compact graph results to the UI and request source ranges on demand.
- Worker outputs — PROGRESS, RESULT, WARNING, ERROR and CANCELLED. Include a recoverable error code and instructions when possible.
- GET /api/projects and POST /api/projects — list or save the signed-in user's approved metadata.
- DELETE /api/projects/:id — verify ownership and remove dependent summaries in one transaction.
- GET /api/usage — return remaining app allowance and next reset without exposing credentials.
- POST /api/assistant — accept request ID, approved snapshot, snippet IDs and question. Validate size, session, origin, source eligibility and quota. Return answer and validated references.
- POST /api/github/resolve — optional metadata lookup for a validated public GitHub owner, repository and ref. Restrict requests to fixed GitHub endpoints.
- Handle invalid input, sign-in required, forbidden access, oversized requests, rate limits and unavailable services explicitly. Bound response sizes. Never put repository contents in URLs.

## 8. Phase-by-phase delivery

Work proceeds by verified outcomes. Each phase ends with a focused test, a progress entry, relevant documentation and a small reviewable commit. Keep unfinished options hidden or clearly labeled. Record deferred work separately.

| Phase | Build | Completion check |
|---|---|---|
| 0 · Planning | Requirements, architecture, cost constraints, fixture and expected graph | One portfolio scenario has a written expected answer before coding |
| 1 · Foundation | Next.js, strict TypeScript, lint, test runner, worker proof of concept | Production build loads the worker and parses two linked files without secrets |
| 2 · Interface | Dashboard, navigation, accessible explorer shell | Keyboard navigation works and sample data is labeled |
| 3 · Storage and identity | IndexedDB first, optional GitHub login and Neon summaries | Local mode works signed out. Two accounts cannot access each other's summaries |
| 4 · Import | ZIP, sample repository and supported public GitHub import | Valid import succeeds. Oversized and incomplete imports produce clear feedback |
| 5 · Parser | Declarations, calls, aliases and source spans | Same-named functions in different files remain distinct |
| 6 · Graph | Reverse links, cycles, reachability and diagnostics | Hand-verified graph matches fixture, including a cycle and a missing import |
| 7 · Visualization | Grouped layouts, filters, legend and list view | Expand and focus a module without losing the selected path |
| 8 · Source | Editor, search, definition and references | Selecting an edge opens its exact call site |
| 9 · Impact | Hypothetical edits and comparison of two snapshots | Added, deleted and modified functions have correct version-specific evidence |
| 10 · AI | Public sample Q&A, reference checks, budgets and cache | Unknown references rejected. Quota exhaustion leaves graph analysis usable |
| 11 · Quality | Complexity, cycles and unused candidates | Fixture counts match the documented counting rules |
| 12 · Tests | Static test ranking and optional per-test coverage | Show recommendation reasons and flag stale evidence |
| 13 · Reports | Markdown, diagram and printable report | Export works without AI and identifies the analyzed version |
| 14 · Optional extensions | Add only independently tested enhancements | Each extension has a fixture, cost review and disable switch |
| 15 · Validation | Correctness, resource, privacy and accessibility tests | Publish results and limitations, including missed links |
| 16 · Deployment | Vercel preview, smoke tests and production configuration | A second device completes the demo without the developer's laptop running |
| 17 · Academic submission | Report, literature review, evaluation, slides and viva | Every result traces to recorded experiments or is labeled proposed |

**Solo milestones.** Phase 9 delivers the core engineering demo. Phase 13 completes the main capstone feature set. Phase 14 is optional. Continue to validation, deployment and submission even if extensions are deferred. Run a Vercel preview during Phase 1 to catch worker bundling issues early.

### Optional implementations

- **Incremental indexing** — hash files and invalidate changed declarations plus reverse dependents. Fall back to rebuilding when compiler configuration changes. Compare each incremental graph with a clean rebuild.
- **Pull request reports** — retrieve base and head revisions read-only, run comparison and preview a Markdown review. Keep posting disabled by default.
- **Architecture history** — store compact per-version metrics and graph differences. Display introduced and removed cycles over selected snapshots.
- **Architecture rules** — define forbidden import patterns, such as UI importing a database adapter. Display the offending source span.
- **VS Code extension** — reuse the pure analysis package and pass the current symbol to an impact command. Compare results with the web fixture.
- **Language support** — add a parser and resolver adapter for each language. Declare supported constructs and validate against language-specific examples.
- **Runtime tracing** — import traces exported from a trusted application. Distinguish sampled observations from inferred paths.
- **Collaboration** — add explicit project memberships and read-only roles before sharing sanitized reports. Test revocation.

## 9. Vercel deployment checklist

1. Generate and commit a package lockfile. Define scripts for development, lint, type checking, unit tests, browser tests and production build. Keep worker code free of Node-only dependencies.
2. Create a small public sample with expected graph results. Bundle it locally. Build and verify the demo without environment variables.
3. Import the Git repository into Vercel as a Next.js project. Deploy a preview. Check worker assets, editor loading, ZIP processing, cancellation and refresh. Keep uploads client-side.
4. For accounts, configure a pooled DATABASE_URL, AUTH_SECRET, GitHub client ID and secret through server environment settings. Configure the callback URL for each deployment. Generate Prisma Client at build time and apply migrations through a controlled release step. Keep preview data separate.
5. For AI, configure GEMINI_API_KEY, GEMINI_MODEL, AI_ENABLED and explicit quota settings. Never prefix secrets with NEXT_PUBLIC_. Fail closed when required settings are absent.
6. Test the production URL in a clean browser with AI disabled, then verify an approved sample request, cache hit, denial at quota and cloud deletion. Check network traffic for unexpected file transfers.
7. Monitor Vercel CPU, transfer, database usage and provider quotas. Stay on applicable free plans, avoid paid fallbacks and preserve a local-only demo. If an integration fails, disable it and redeploy the last verified revision.

## 10. Evaluation and presentation

**Research question.** At the same test execution budget, does adding function-level paths and per-test coverage detect more regressions than file-based selection?

Start with a controlled fixture containing a shared calculation, an unrelated function in the same file, a renamed import, an unused export, a circular dependency, a deleted helper and a dynamic call. Manually label expected edges before measuring. Expand to several licensed repositories with deterministic tests. Record the revision, hardware, browser, test runner, sample size, cold and warm timings and unsupported syntax.

| Experiment | Baseline and measurement |
|---|---|
| Dependency extraction | Compare with manually labeled edges. Precision = correct reported edges / all reported edges. Recall = correct reported edges / all expected edges |
| Change impact | Compare file-only traversal with symbol traversal on labeled edits. Count false alarms and misses separately |
| Test prioritization | Compare full suite, Jest related tests, static graph and graph plus coverage. Record time to first failure, selected runtime and missed failures |
| Controlled faults | On trusted local fixtures introduce one mutation at a time. Detection retained = faults detected by selected tests / faults detected by full suite |
| AI explanations | Use the same questions and model with keyword-only and graph-assisted retrieval. Review answer correctness and citation support independently |
| Browser performance | Record time to first usable graph, peak memory where available, cancellation delay and failure rate across repository sizes |

Keep historical coverage separate from evaluation runs. Exclude unstable tests with reasons. Report zero-denominator metrics as unavailable. A test that passes after a change does not prove the function was unaffected. Do not claim statistical significance from a small demonstration.

**Jury demonstration.** Load the sample, locate calculatePortfolioValue, open a caller's source line, compare two versions, show why a portfolio test ranks first, then disable AI and export the same impact report. Finish with one missed dynamic edge and explain the limitation.

## 11. References and prior work

- [GitNexus](https://github.com/abhigyanpatwari/GitNexus) — existing graph and impact features. Compare workflows and avoid claiming graph visualization alone as novel.
- [TypeScript Compiler API](https://github.com/microsoft/TypeScript/wiki/Using-the-Compiler-API) and [ts-morph references](https://ts-morph.com/navigation/finding-references) — symbol resolution and navigation.
- [Aider repository map](https://aider.chat/docs/repomap.html) and [RepoGraph](https://arxiv.org/abs/2410.14684) — ranking and graph-based retrieval.
- [SWE-QA](https://arxiv.org/abs/2509.14635) — repository question evaluation.
- [IIT Kharagpur co-authored regression test selection study](https://www.cse.iitk.ac.in/users/swarnendu/files/papers/sigsoftsen.pdf) — graph-based test selection in embedded applications. Evaluate applicability to web projects separately.
- [Jest CLI](https://jestjs.io/docs/cli) and [Stryker](https://stryker-mutator.io/) — related-test baseline and controlled mutation testing.
- [Vercel Hobby](https://vercel.com/docs/plans/hobby), [function limits](https://vercel.com/docs/functions/limitations) and [Neon pricing](https://neon.com/pricing) — verify current allowances before release.
- [Gemini pricing](https://ai.google.dev/gemini-api/docs/pricing), [project quotas](https://aistudio.google.com/rate-limit?timeRange=last-28-days) and [usage terms](https://ai.google.dev/gemini-api/terms) — check eligibility, privacy and model access before enabling AI.

## 12. Starting instructions for Astra Codex

Use this specification as the project brief. Inspect the workspace and preserve existing work. Start with Phase 0. Create or update AGENTS.md, README.md, docs/PRD.md, docs/ARCHITECTURE.md, docs/DATABASE.md, docs/DESIGN_SYSTEM.md, docs/ROADMAP.md, docs/DECISIONS.md and docs/PROGRESS.md. Define the portfolio fixture and expected graph before implementing the analyzer. Record local-only behavior, supported syntax, cost controls and acceptance checks. Do not invent passing results or credentials.

For each implementation phase, identify the smallest working change, add tests, implement it and run the relevant checks. Record actual outcomes, changed files, limitations and the next phase. Use a focused Conventional Commit message. Keep provider credentials out of source control. Leave paid services, external publishing and automatic pull request comments disabled unless explicitly authorized.
