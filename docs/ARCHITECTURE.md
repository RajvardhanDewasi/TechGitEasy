# System architecture

## Guided PaperTrade tour

The landing action and workspace Help open one lazy [guide](../src/features/tour/tour.tsx). Its [step registry](../src/features/tour/steps.ts) pairs Next.js demo routes with stable `data-tour` targets, readiness checks and interaction results. The modal loads a fresh same-origin frame per guided view. This leaves the original page mounted, including unsaved local work. Only sample identifiers enter the frame URL. The frame cannot resume the parent tour recursively.

The guide measures targets while active, including transformed graph nodes. Its non-intercepting ring follows the target and the instruction card has reserved space outside the frame. After ten seconds without a target the visitor can reload the view or continue. Navigating to a citation also offers a return action. Graph selection, snapshot comparison and the offline question use existing PaperTrade handlers.

Session storage holds the step number. Refresh restarts that step and resets temporary interactions. Local storage remembers dismissal or completion. With storage disabled the tour still runs in memory. A browser reload retains normal workspace limitations for unsaved imports. The tour adds no server endpoint, AI calls or third-party assets.

## Phase 4 ingestion

The [controller](../src/features/workspace/intake.tsx) previews public metadata directly with GitHub. A [single-use worker](../src/workers/import.worker.ts) receives an immutable public revision or a local File. The [shared pipeline](../src/ingestion) produces Project with virtual tree, accepted files and evidence. An explicit save publishes one complete Dexie transaction. Text search uses another temporary worker. The inspector opens within the existing route and keeps paths out of URLs. PaperTrade retains its own evidence model. No private source reaches a server. Read [ingestion](REPOSITORY_INGESTION.md) and [analysis interfaces](SEMANTIC_ANALYSIS.md). Future source retrieval proposals below are superseded by this direct-browser approach.

## Implemented in Phase 3

The workspace remains publicly navigable. A client [account provider](../src/features/account.tsx) probes the same-origin session endpoint after hydration. It rechecks on focus, restored pages and expiry. An identity change remounts account-bound state. A cross-tab signal contains only a timestamp. UI preferences are shared browser defaults until explicit save or restore. Server and client share [narrow input schemas](../src/lib/metadata.ts).

The [catalog](../src/features/workspace/catalog.tsx) merges bundled, scoped local and owner-only cloud rows. The [storage module](../src/storage/local.ts) loads on demand and performs small all-or-nothing IndexedDB writes. The [server](../src/server) uses Auth.js database sessions, an identity-only Prisma adapter and a lazy PostgreSQL pool. Each protected [handler](../src/app/api) checks the server-side cookie, expiry, owner, operation and payload. A header rejects stale account contexts. The session identity alone selects the owner. A cloud-only row has no source. Reviewed fixture files are bundled separately. See the [backend integration reference](BACKEND_HANDOFF.md).

## Implemented in Phase 1

The Phase 1 sandbox, now at `/sandbox`, renders a static shell with a client-side worker control and a theme switch. A click creates a named module worker using a bundler-resolved URL. TypeScript is imported only inside the worker's dependency tree. The initial HTML contains no reference to the emitted compiler chunk. No cloud calls, durable storage or imported user code are involved.

| Location | Implemented responsibility |
|---|---|
| [src/app](../src/app) | App Router, metadata, responsive viewport, theme and status tokens, loading, error and missing-page states |
| [src/components](../src/components) | Sample display, worker lifecycle and results, theme switch and a local button using shadcn conventions |
| [src/config](../src/config) and [src/lib](../src/lib) | Version, feature defaults, future limits and class merging |
| [src/analysis](../src/analysis) | Two fixed source strings, result type and React-independent TypeScript parser |
| [src/workers](../src/workers) | Worker entry point, typed request/reply validation and safe error codes |
| [tests](../tests) | Unit, integration and Playwright browser checks |

The Phase 1 protocol uses one `ANALYZE` command with a positive job ID and two bounded files. `RESULT` contains declaration and import evidence. `ERROR` carries a safe category. Job zero is reserved for an invalid envelope without a usable ID. The browser terminates on cancellation, completion, failure or unmount and rejects late replies. Snapshot and progress messages in [the proposed API](API.md) belong to future phases.

The parser reads syntax trees and syntax diagnostics using a two-file in-memory host with no default library, module loading, execution or output. It matches one relative named value import in the second file to a top-level exported function in the first. This deliberately narrow rule supports renamed imports. It does not resolve packages, re-exports, scopes or runtime calls. The release design below remains planned.

## Workspace navigation · Phase 2C

The landing page at `/` owns the marketing header, interactive graph and footer. Its **Open Workspace** link enters a separate [App Router layout](../src/app/workspace/layout.tsx) at `/workspace`. The root theme provider remains shared. A persistent client [shell](../src/features/workspace/shell.tsx) wraps the server-rendered page slot. It owns overlay state, keyboard listeners and focus return. The navigation scrolls independently of the content area. Future canvases and editors can occupy the entire main grid cell without the padding used by the preview pages.

| Route | Current behavior |
|---|---|
| `/workspace` | Demo entry and recent scoped saves |
| `/workspace/repositories` | Bundled sample and personal local/cloud metadata |
| `/workspace/import` | Previews GitHub, imports public revisions or local ZIPs and opens PaperTrade |
| `/workspace/settings` | Account, preferences, storage and independent erasure |
| `/workspace/[repositoryId]/[view]` | Validates the public sample ID and view before mounting a demonstration tool |

[Navigation configuration](../src/features/workspace/routes.ts) defines labels, icons, command names, destinations, active matching, breadcrumbs and the static parameters for eleven views. The public ID `papertrade` supports `overview`, `architecture`, `code`, `dependencies`, `assistant`, `impact`, `tests`, `quality`, `api`, `documentation` and `reports`. The [sample identity](../src/config/sample.ts) and [inert excerpts](../src/components/landing/sample.ts) are shared with the landing demo.

The URL determines selection on refresh, direct entry and history navigation. Global routes have no selection. From these pages a repository command opens a chooser that remembers the requested view until dismissed. Clearing the selection returns to the dashboard. Unknown IDs display an unavailable state with a recovery link. Unknown views use the missing-page boundary. Next.js loading and error boundaries provide pending and retry states without starting an analysis job.

The URL exception applies only to the fixed, public sample identifier. Never construct routes from user source, paths or repository names. Guest Mode requires no authenticated session. The same-origin probe can fail without disabling the demo. IndexedDB repository writes require an explicit save. A hydration-safe subscription reads the sidebar preference and listens for storage changes. The existing provider handles themes. Read [the decisions](DECISIONS.md) before introducing private workspace identifiers.

## Local demonstration architecture · Phases 2D–2H

The public [projection](../src/analysis/sample/projection.ts) supplies inert excerpts to both experiences. The [snapshot adapter](../src/analysis/sample/repository.ts) adds frozen declarations, test callbacks, imports, calls, route and model evidence and diagnostics. Pure functions over these snapshots drive traversal, ranking, quality and document generation. The example is small enough for bounded local operations. Production analysis still belongs to the worker.

A [client dispatcher](../src/features/workspace/repository-page.tsx) inside Suspense reads the public fixture selection and loads the relevant tool. URLs carry only reviewed sample keys, revision and one-based positions. Future private selections must use opaque handles. Session history is scoped to the persistent layout. Conversations, editor models and import state remain local to their pages. See the [workspace components](../src/features/workspace) for the individual tools.

## Proposed application

**Proposed design.** The browser owns the analysis. A small, optional server authenticates users and protects shared resources. The minimal deployment serves the app and a versioned public sample. A visitor can trace callers, compare versions and produce reports without an account.

## Trust boundaries and data flow

```mermaid
flowchart LR
  subgraph Device["Browser on the user's device"]
    ZIP["Local ZIP or bundled sample"] --> W["Analysis worker"]
    UI["Workspace UI"] <-->|"commands and views"| W
    W <-->|"opt in"| IDB[("IndexedDB")]
    UI <-->|"visible groups only"| L["Layout worker"]
    UI --> E["Read-only source view"]
    UI --> Report["Local export"]
  end
  GH["GitHub REST"] -->|"public tree and blobs"| W
  subgraph Hosted["Optional Node.js route handlers"]
    Auth["Session and ownership"]
    Meta["Approved metadata"]
    Gate["Sample and budget checks"]
    Auth --> Meta
    Auth --> Gate
  end
  UI -->|"sign in or save approved summary"| Auth
  UI -->|"eligible sample IDs and reviewed question"| Auth
  Auth <-->|"OAuth"| OAuth["GitHub identity"]
  Meta --> DB[("Neon PostgreSQL")]
  Gate <-->|"atomic reservation"| DB
  Gate -->|"approved excerpts only"| AI["Gemini"]
```

The GitHub source fetch is initiated **by the browser**. The optional resolve endpoint handles metadata only. No upload path exists for arbitrary archives, paths, source, embeddings, full graphs, coverage, private questions or reports. Static sample assets and a curated server excerpt manifest come from the project's own reviewed fixture. The manifest is independent of submitted files. Avoid third-party scripts, analytics and remote fonts in the workspace. Do not place repository values into page routes, query strings, referrers, crash reports or server-rendered props.

## Modules and dependency direction

| Proposed location | Owns | Boundary |
|---|---|---|
| `src/app/` | Public pages, shell, layouts and thin route handlers | Render the public shell on the server. Mount browser features as client components. |
| `src/features/` | Import, explorer, source, impact, tests, assistant, quality and export views | Render bounded view models. Keep panel state separate from analysis state. |
| `src/workers/` | Job controller adapters, progress, transport and layout | Only transport knows worker message APIs. Never transfer a compiler object. |
| `src/analysis/` | Pure normalization, virtual host, parsing, graph, diff, ranking, metrics and report logic | Consume typed data and explicit capabilities. No React, Node filesystem, database or provider calls. |
| `src/storage/` | IndexedDB stores, staged writes, migration and erasure | Support a memory implementation with equivalent IDs. |
| `src/server/` and `prisma/` | Auth adapter, validation, database, rate controls and restricted provider adapter | Expose only narrow contracts. No secrets in client imports. |
| `tests/fixtures/` | Inert project snapshots, annotated spans, expected answers | Keep labels independent of implementation. |

Keep shared message types and runtime validators free of platform imports. Domain code accepts immutable inputs. A worker can run the same graph operations exercised by unit tests. Import heavy components on demand. Defer editor services until a file opens and ELK until a graph view is requested. Render graph, impact and test explanations from the same edge IDs. Use stable selection keys across panels and store version IDs with navigation history.

## Worker lifecycle

```mermaid
sequenceDiagram
  actor User
  participant UI as Workspace
  participant W as Analysis worker
  participant Store as Local store
  User->>UI: Select input
  UI->>W: IMPORT with job and candidate snapshot
  W-->>UI: PROGRESS and skip diagnostics
  alt Cancel or invalid input
    UI->>UI: Invalidate job and abort fetches
    UI->>W: CANCEL or terminate
    UI->>Store: Discard staging
  else Import complete
    W-->>UI: RESULT with manifest identity
    UI->>W: ANALYZE for the same candidate
    W->>W: Parse, resolve, link and index
    opt Save locally authorized
      W->>Store: Stage batches and commit ready marker
    end
    W-->>UI: RESULT with mode, counts and view handle
    UI->>W: QUERY_SYMBOL or TRACE_IMPACT
    W-->>UI: RESULT with evidence page
  end
```

One active analysis job per workspace. Serialize mutating stages and give each command a unique job ID. Keep a workspace generation token so late events cannot win a race against cancel or reopen. Queries read the last ready snapshot or wait when the worker is busy. Pass Blob handles or transferable buffers once, retain plain indexes in the worker and page source excerpts to the UI. A separate layout worker only positions the current projection. Ignore layout replies for old selections.

Send progress between bounded batches. A synchronous compiler pass may never see a cancel message in time. The controller invalidates the generation immediately and terminates a busy worker, aborts outstanding requests, then starts fresh. Keep the last ready input handles in memory until replacement so an unsaved graph can be rebuilt. Discard incomplete indexes. On close, release handles, object URLs, editor models, compiler programs, workers and pending writes. Browser memory reclamation timing is outside the app's control.

## From repository to evidence

1. **Acquire.** Accept a labeled bundled sample, a local file or a validated public GitHub URL with a separate ref. Resolve visibility and pin a commit before loading selected blobs. Check rate headers, truncation, response counts and bytes. If incomplete, offer ZIP and never silently label partial data complete.
2. **Screen.** Enforce the [capacity policy](PRD.md) while expanding every entry, including ignored content. Bound the directory scan before allocation. Reject encrypted, nested, symlink, absolute, drive, UNC, parent, duplicate or ambiguous normalized paths. Skip binary, credentials, environment files, dependencies, generated output and vendor folders. Report redacted reasons. Parse package and config data as bounded text only. Never install, evaluate or follow embedded instructions.
3. **Identify.** Preserve case and original decoded text, normalize separators and compute file digests. Hash a sorted length-delimited manifest of paths and content hashes. Track commit, manifest, import ID, parser, rules, mode and settings separately. A content hash identifies bytes, not public provenance.
4. **Parse.** Map supported source to virtual files. Supply only bundled declarations and a safe JSX and path-mapping subset. Interpret legacy `baseUrl` within the virtual root. Disable plugins, automatic type acquisition, external config loading and filesystem fallthrough. Create a TypeScript program in the worker. Walk declarations, scope, exports, calls, JSX and literal route registrations. Store half-open UTF-16 offsets and one-based line ranges.
5. **Resolve.** Follow aliases and re-exports with a visited set. Try explicit project paths, mapped candidates and index files under a documented extension order. Use the checker for call targets. Classify external modules, missing imports, computed dispatch and ambiguous symbols separately. Fall back to syntax-only mode on resource pressure with user-visible limitations. Keep sound file links.
6. **Link.** Emit nodes and evidence records, then build incoming and outgoing adjacency. Run literal Express route recognition first. Add router prefixes, Next.js route files, literal fetch and recognized model operations only with individual fixtures. Uncertain matching remains inferred.
7. **Query.** Run reverse searches, cycle detection, bounded path expansion and local text search on the full index. Collapse groups for layout only. For version comparison serialize compact indexes and discard the first compiler program before building the second. Rehydrate source on demand.
8. **Explain.** Show version, rule, source location and evidence class for each step. Offer local filters, coverage provenance and reproducible Markdown or print export. Preserve limits, unresolved links and omitted files in exported findings.

## Graph semantics

Node kinds include directory, file, test file, function, class, method, variable, component, route, data model and external package. A test file specializes a file. A symbol ID includes snapshot, normalized path, scope, name and declaration offset. Cross-version matching is an explicit mapping with ambiguity handling.

| From → to | Relations | Role |
|---|---|---|
| Directory → child, file → symbol | CONTAINS, DEFINES, EXPORTS | Structure and lookup. Excluded from semantic propagation. |
| File → file or package | IMPORTS | Module graph. Tag type-only bindings separately. |
| Caller → callee, class → base | CALLS, EXTENDS | Semantic graph when resolved. Do not invent dispatch targets. |
| Route → handler, UI → route | HANDLED_BY, REQUESTS | Registration and inferred method/path match |
| Operation → model | READS_FROM, WRITES_TO | Canonical names for the specification's READS and WRITES, inferred unless stronger evidence exists |
| Test file → symbol | TESTS, COVERS | Derived static evidence and separate observed per-test ranges |

Store every supporting site with snapshot, source file/span, extraction rule, evidence class and optional provenance. Resolved links have a unique supported target. Inferred links carry assumptions. Observed coverage requires a matching per-test record. Unresolved references retain their expression and reason locally without fabricated target nodes. Multiple sites can support a single adjacency. Traverse the resolved graph separately from the inclusive graph so an inferred shortcut cannot hide a longer verified path. See [algorithm rules](ALGORITHMS.md).

## Identity, privacy and AI

Default to a signed-out session. Optional GitHub OAuth verifies state and callback at the server and establishes an expiring, secure, HTTP-only session. A session identifies the owner, never grants access to private source. On each cloud action resolve the session and constrain the query by owner. Explicit approval sends a neutral label, digest and bounded aggregate counts. Reopening elsewhere may require reimport. [Data lifecycle](DATABASE.md)

```mermaid
flowchart TD
  Q["Question or selection"] --> Search["Local symbol, term and graph search"]
  Search --> View["Local results with source links"]
  Search --> Check{"Eligible approved sample and consent?"}
  Check -->|No| View
  Check -->|Yes| Preview["Review exact excerpts and question"]
  Preview -->|Explicit submit| Hit{"Valid user cache hit?"}
  Hit -->|Yes| Cited["Show answer beside evidence"]
  Hit -->|No| Verify["Server verifies session, origin, IDs and budget"]
  Verify -->|Denied| View
  Verify -->|Reserved| Generate["One bounded generation"]
  Generate --> Validate{"References valid?"}
  Validate -->|Yes| Cited
  Validate -->|No or unavailable| View
```

Retrieval-augmented generation means searching **first**, then giving a language model a few relevant passages. Rank exact symbols, filenames, keywords and graph neighbors, deduplicate spans and fit the prompt budget. Send opaque approved IDs and reviewed question only. Reconstruct identical excerpts from a fixed server manifest. Treat all text as untrusted, deny tools and never include secrets or private material. Display sanitized text and validated links. A valid link still needs human review for relevance. The [API contract](API.md) defines atomic reservation and refusal behavior.

## Recovery and caching

| Failure or change | Required behavior |
|---|---|
| Unsafe or unsupported input | Abort unsafe loads. Show counts, offending rule, recovery and prior ready state. Distinguish safe skipped files. |
| Large AST or worker crash | Release compiler and staging, offer reduced input or syntax-only retry. Mark missing precision in every downstream view. |
| Storage denial, eviction or version mismatch | Continue in memory if possible. Explain missing data and request matching reimport. Never silently persist. |
| Graph overflow or layout error | Group, page or switch to the list. Mark capped search results partial independently. |
| Missing auth, database, GitHub or AI | Disable the affected action, retain local features, offer ZIP or evidence search. No automatic generation retries. |

Cache only static app assets publicly. Set private routes to no-store. Reuse local analysis only for matching repository, commit or manifest, settings, parser, rule and mode versions. Invalidate dependent indexes and reports on change. Scope answers to the signed-in user, approved revision, exact question, context hash, prompt version and model. Clear on sign-out or revocation. [Database](DATABASE.md) details retention.

## Deployment and unresolved risks

Serve static assets and lazy browser chunks from the Next.js deployment on Vercel Hobby. Keep optional Node functions short and data bounded. Use pooled Neon access only for cloud mode. No queue or background server. Verify worker paths, compiler compatibility, CSP, memory and cancellation in a production build early. Test no-secret mode first and permit preview or production publishing only after authorization. [Deployment checklist](DEPLOYMENT.md) · [Decision record](DECISIONS.md)

## Phase 5 · Imported source analysis

Intake and catalog open the same Inspect component. Its [job controller](../src/features/workspace/use-analysis.ts) handles an exact local cache or a single-use [worker](../src/workers/semantic.worker.ts). START_ANALYSIS, ANALYSIS_PROGRESS, ANALYSIS_COMPLETE and ANALYSIS_ERROR carry job, repository, snapshot and engine identity. Progress includes elapsed milliseconds and optional file counts. Worker construction initializes a job. Termination is hard cancellation and disposal even during synchronous checking. Diagnostics travel with the completed result. The abort signal covers storage. Unmounting the account partition cancels work.

The [pure package](../src/analysis/semantic) produces data without React, filesystem, network or database imports. The UI imports only the model and navigation index. The demo sandbox and PaperTrade stay independent. The presence of a validated result enables imported symbols and API views. Graph, AI, impact, regression and scoring remain unavailable on imports. See [implementation](SEMANTIC_ANALYSIS.md).

## Phase 6 · snapshot graph

The semantic worker builds the [graph](../src/analysis/graph/build.ts) before returning a successful job. Node indexing, linking, SCC analysis and ranking share progress, deadline and cancellation with analysis. Reanalysis rebuilds the graph. Dexie v3 stores the optional graph inside the semantic manifest in the existing atomic transaction. No extra reads, schema migration, provider or cloud payload. The controller rejects stale jobs and validates graph identity and references. Older semantic records remain usable until rebuilt. Explicit cache clearing removes the graph with its parent.

The imported [Dependency Explorer](../src/features/workspace/graph-explorer.tsx) sends only edge topology to a separate short-lived query worker. It reuses filtered adjacency until the filter changes. Result rows reference original evidence offsets. [Graph renderer](../src/features/workspace/map-flow.tsx).

## Phase 7 · Imported architecture

[Inspect](../src/features/workspace/inspect.tsx) loads the React Flow map on demand. Only a validated graph enables the tab. [The worker](../src/workers/map.worker.ts) receives a compact snapshot projection once, builds filtered scenes and reuses the existing Dagre layout when node IDs, ordered endpoints and orientation match. Each response carries a sequence number. Superseded replies are ignored. Leaving the tab terminates the worker and removes the canvas while retaining state. A 20-second timeout offers retry. The list and canvas share one scene and original evidence IDs.

[Local exports](../src/features/workspace/map-art.ts) draw a standalone vector diagram or rasterize it using browser canvas. PNG is bounded by 8,192 pixels per side and 16 million pixels total. JSON includes displayed groups and their original records. Exports can include identifying names and evidence. Nothing is uploaded. [Source navigation](../src/features/workspace/source.tsx).

## Phase 8 · Source navigation

[Inspect](../src/features/workspace/inspect.tsx) retains one [editor session](../src/features/workspace/source.tsx) for the current project. Tool changes release the Monaco view and its model. Tabs hold positions, never a second copy of each document. Only the active file is modeled. The project already holds accepted strings within import limits. Language labels come from ingestion. Inert tokenization stays local and other formats can use plain text. No TypeScript server, imported plugin or remote source loader runs. PaperTrade keeps its own controls.

The semantic index resolves exact identifier positions, including aliased references. Hover, occurrences, peek and reference lists use the same declaration ID. Incoming and outgoing edges link separately to endpoints and evidence. A file or symbol jump requests a vertex in the All projection. Returning through Architecture retains that map. Text matching runs in a fresh [worker](../src/workers/search.worker.ts) per debounced query. Code Explorer includes the self-contained worker functions in its own bundle. Each worker starts from a local Blob URL using only application code. Queries and files arrive as structured messages after readiness. Completion and cancellation release the worker and revoke its URL. Invalid, superseded and timed-out work cannot publish late results.

## Phase 9 · Local impact jobs

The imported workspace opens [Review](../src/features/workspace/review.tsx) from the tool bar, source or architecture. The sample continues to use its separate reviewed records. A validated active graph is the head. The optional base comes from saved history for the same repository and requires its own compatible analysis. GitHub identity uses owner and name. ZIP identity uses the archive name. Confirm the revisions before treating a same-name upload as a successor.

The [impact worker](../src/workers/impact.worker.ts) owns comparison and propagation. Only a fresh comparison needs both file bodies. A selection can reuse fingerprints' change records while the analysis stamps match. Cancellation terminates the job, suppresses late replies and aborts an active cache write. Results publish together. Base source, graph and dependency views retain that revision. The diagram reuses Phase 7 layout and React Flow on the inspected paths. Monaco uses a bundled local worker for the side-by-side diff. The [export worker](../src/workers/impact-export.worker.ts) serializes local evidence. Browser print supports Save as PDF. Exports include private names and paths and must be reviewed before sharing.

## Phase 10 assistant boundary

Imported workspace questions run in assistant.worker.ts. Only explicit history storage uses IndexedDB v7, scoped by account, repository and snapshot. The separate PaperTrade review flow sends a fixed selection to /api/ai after consent. The server reconstructs reviewed source, validates the digest, reserves usage in PostgreSQL and calls @google/genai once. Answers render as inert text with local source controls. See [Gemini setup](GEMINI_SETUP.md).

## Phase 11 · Quality data flow

The semantic worker collects function counters in the existing declaration traversal, scans file trivia and token windows, then joins runtime edges and SCCs after graph construction. The existing cancellable job publishes Result.quality with the semantic snapshot. The q11.0 engine suffix invalidates old records. The existing IndexedDB transaction saves metrics only for saved projects under account, repository, snapshot, manifest and engine checks. No schema change. Memory-only imports remain ephemeral.

The imported workspace uses debt.tsx with the existing source and architecture callbacks. Threshold changes filter cached measures in memory and reset on leaving the dashboard. quality.worker.ts serializes all findings with current limits for local downloads or text-only printing. Exported reports contain identifiers and paths. Review before sharing. The PaperTrade quality page retains its separate sample data.

## Phase 12 · Local test intelligence

The semantic worker discovers test registrations before graph construction. Engine suffix tests12.0 invalidates stale semantic records and dependent impact keys. Saved imports reuse IndexedDB semantic records (including testFiles) and Phase 9 impact paths keyed by both revisions and settings. No separate copy of these records or storage migration is needed. Memory-only imports remain ephemeral.

Test Intelligence and Impact Analyzer share the selection, comparison and navigation state in review.tsx. The test-selection worker ranks one side at a time, parses optional coverage and renders exports. Ranked views are recomputed from cached evidence. Coverage files and coverage-assisted rankings are never persisted. The base view uses its own source navigator. The head checklist is separate. Unmounting or replacing a job terminates the worker. No test runner or external processing is involved. See [coverage and use](TEST_INTELLIGENCE.md).

## Phase 13 · Local documentation

The imported workspace launches publisher.tsx with the selected project, semantic result and optional completed impact or recommendation context. The documents worker builds bounded sections and six edge projections. One sanitized model supplies Mermaid source and a separate SVG representation. No imported diagram, template or runner is evaluated. The main thread retains the edited Markdown and renders an escaped heading, list and paragraph subset inside a sandboxed frame. Print uses that frame. ZIP assembly uses the existing zip.js dependency in the worker.

Only explicit saves use [IndexedDB v8](DATABASE.md). The imported publisher has no generation API connection. PaperTrade A alone can append an eligible cited explanation through the existing reviewed Chat component. Its frozen inputs, account and quota checks still apply. See [usage and limitations](DOCUMENTATION.md).

## Phase 14 · Workspace extensions

The importer delegates public PR reads to revisions.worker. The imported workspace lazy-loads extension dialogs and uses a cancellable revision job for historical reads and comparisons. Local versions use scoped IndexedDB. Public commit trees are requested explicitly and stay in memory. Semantic workers plan reuse before indexing. Rules, reading order and static traversal consume analyzed data without running project code. See [advanced tools](ADVANCED_TOOLS.md).

## Phase 15 · Verification

A semantic baseline must match its own stored manifest and contain each supported path exactly once before incremental reuse. Graph restore checks node key uniqueness, site membership and integral offsets. Revision worker lifecycle follows the active job identity. Time Machine keeps at most four additional fetched commits per open tool and stops after 100 commit pages. Cross-version cycle comparison indexes membership with sets.

## Worker startup and execution budgets

Downloads can outlast a computation budget on slow connections. The [execution timer](../src/features/workspace/execution-budget.ts) starts once, after a worker signals readiness, and stops on completion, cancellation, failure or cleanup. ZIP extraction gets 30 seconds after loading the reader. Semantic analysis gets 90 seconds after loading the compiler and optional baseline modules. Architecture and impact layouts get 20 seconds per layout after graph initialization. The map retains the latest settings while waiting and runs one layout at a time.

The sandbox, dependency queries, local assistant retrieval, quality, impact, exports, regression selection, revisions and documentation have no application timer that charges worker startup. Monaco's diff computation limit applies inside the editor and its cleanup timer runs on navigation. Repository search uses a local Blob worker. GitHub fetch deadlines remain separate. Web worker bundles still require connectivity on a cold cache. Network failure or browser cancellation can interrupt loading.
