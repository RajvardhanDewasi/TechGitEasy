# System architecture

## Production workspace and homepage

The [homepage generator](../scripts/architecture.mjs) reads ten allowlisted TypeScript files and verifies nine selected imports. It checks static, type-only and dynamic declarations against expected relative or alias paths. Missing evidence stops generation. The [snapshot](../src/components/landing/architecture.json) contains file identities, roles, line numbers, selected edges and short export outlines. No source bodies, environment files or account records are copied.

After moving a module or changing imports, run `npm run architecture` and review the JSON diff. Run `npm run architecture -- --check` to detect drift. Changes to graph membership also require updating [both path layouts](../src/components/landing/map-layout.ts). Reverse BFS computes counts and one shortest path per consumer. A hypothetical rename illustrates review scope without changing source.


## Phase 4 ingestion

The [controller](../src/features/workspace/intake.tsx) previews public metadata directly with GitHub. A [single-use worker](../src/workers/import.worker.ts) receives an immutable public revision or a local File. The [shared pipeline](../src/ingestion) produces Project with virtual tree, accepted files and evidence. An explicit save publishes one complete Dexie transaction. Text search uses another temporary worker. The inspector opens within the existing route and keeps paths out of URLs. No private source reaches a server. Read [ingestion](REPOSITORY_INGESTION.md) and [analysis interfaces](SEMANTIC_ANALYSIS.md). Future source retrieval proposals below are superseded by this direct-browser approach.

## Implemented in Phase 3

The workspace remains publicly navigable. A client [account provider](../src/features/account.tsx) probes the same-origin session endpoint after hydration. It rechecks on focus, restored pages and expiry. An identity change remounts account-bound state. A cross-tab signal contains only a timestamp. UI preferences are shared browser defaults until explicit save or restore. Server and client share [narrow input schemas](../src/lib/metadata.ts).

The [catalog](../src/features/workspace/catalog.tsx) lists device imports from the active partition and approved public GitHub metadata for the authenticated owner. Legacy stores remain intact. A cloud record can open only when the local URL, commit and manifest agree.

## Workspace navigation

| Route | Behavior |
|---|---|
| `/workspace` | Recent saved projects, local snapshot counts and first-import actions |
| `/workspace/repositories` | Filter, rename, remove or reopen saved snapshots |
| `/workspace/import` | Public GitHub, ZIP or public pull request. The ZIP shortcut uses `?source=zip` |
| `/workspace/settings` | Account, device storage and interface preferences |
| `/workspace/[repositoryId]/[view]` | Legacy links redirect to repository selection |
| `/sandbox` | Redirects to import |

The selector and command palette open the same imported tools. A saved selection is restored on its own browser history entry after matching the account scope, repository and snapshot in the local catalog. Explicit selection and source or graph links take priority. Unsaved imports stay in memory. The homepage graph is never a workspace fallback.


## Proposed application

**Proposed design.** The browser owns the analysis. A small, optional server authenticates users and protects shared resources. The minimal deployment serves the app and a versioned public sample. A visitor can trace callers, compare versions and produce reports without an account.

## Trust boundaries and data flow

```mermaid
flowchart LR
  subgraph Device["Browser on the user's device"]
    ZIP["Local ZIP"] --> W["Analysis worker"]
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
    Gate["Approval and budget checks"]
    Auth --> Meta
    Auth --> Gate
  end
  UI -->|"sign in or save approved summary"| Auth

  Auth <-->|"OAuth"| OAuth["GitHub identity"]
  Meta --> DB[("Neon PostgreSQL")]
  Gate <-->|"atomic reservation"| DB
  Gate -->|"approved excerpts only"| AI["Gemini"]
```

The GitHub source fetch is initiated **by the browser**. The optional resolve endpoint handles metadata only. No upload path exists for arbitrary archives, paths, source, embeddings, full graphs, coverage, private questions or reports.  The manifest is independent of submitted files. Avoid third-party scripts, analytics and remote fonts in the workspace. Do not place repository values into page routes, query strings, referrers, crash reports or server-rendered props.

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

1. **Acquire.** Accept a local file or a validated public GitHub URL with a separate ref. Resolve visibility and pin a commit before loading selected blobs. Check rate headers, truncation, response counts and bytes. If incomplete, offer ZIP and never silently label partial data complete.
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
  Search --> Check{"Approved revision and consent? Currently none"}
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

The [pure package](../src/analysis/semantic) produces data without React, filesystem, network or database imports. The UI imports only the model and navigation index.  The presence of a validated result enables imported symbols and API views. Graph, AI, impact, regression and scoring remain unavailable on imports. See [implementation](SEMANTIC_ANALYSIS.md).

## Phase 6 · snapshot graph

The semantic worker builds the [graph](../src/analysis/graph/build.ts) before returning a successful job. Node indexing, linking, SCC analysis and ranking share progress, deadline and cancellation with analysis. Reanalysis rebuilds the graph. Dexie v3 stores the optional graph inside the semantic manifest in the existing atomic transaction. No extra reads, schema migration, provider or cloud payload. The controller rejects stale jobs and validates graph identity and references. Older semantic records remain usable until rebuilt. Explicit cache clearing removes the graph with its parent.

The imported [Dependency Explorer](../src/features/workspace/graph-explorer.tsx) sends only edge topology to a separate short-lived query worker. It reuses filtered adjacency until the filter changes. Result rows reference original evidence offsets. [Graph renderer](../src/features/workspace/map-flow.tsx).

## Phase 7 · Imported architecture

### ARC-1 and ARC-2 · Projection and navigation

[Inspect](../src/features/workspace/inspect.tsx) loads React Flow only for a validated graph. [Classification](../src/analysis/graph/architecture.ts) annotates the snapshot without rewriting any graph record. File and symbol kinds, React and hook roles, Next and Express route registrations, handler and request edges, framework imports, and path segments provide evidence. A matching directory is a naming heuristic. Ambiguous files fall back to a source subtree or Modules. A database operation marks its own vertex. A test file takes precedence over other hints. External integration groups represent local adapters, never invented package vertices.

System partitions vertices by responsibility before layout. Paths identify client and server roots at any repository size. Router ownership, resolved controller imports, package imports and database operations refine the role. A model directory with persistence evidence can include barrel files. Ambiguous sources share an Application group. Tests require an explicit filter. A missing edge can reflect incomplete analysis.

Module groups registered endpoints by router name or literal resource and groups related server files by matching domain names. Its overview budgets 14 groups, opening router families first and keeping larger families intact. Opening a role replaces the scene with its children. Opening a router lists endpoints with source links in the inspector. Back restores the previous selection and viewport during the session. Detailed and Dependencies retain raw records. Legacy map preferences start on System once, preserving named views and source records.

[Projection](../src/analysis/graph/scene.ts) maps each visible endpoint to one item. Grouped wires exclude containment, structural edges and within-group hops. Each ordered pair produces one wire with the original edge indices and distinct evidence layers. Mixed wires use the strongest available line style and the inspector lists each relationship separately. Detailed wires additionally distinguish relationship types. Counts are graph records, not call frequency. A grouped shortest path describes connectivity between groups and can pass through different members at consecutive hops. Use Detailed to verify symbol continuity. Heat shows incoming edge counts in the filtered projection relative to the highest count among displayed items.

### ARC-3 and ARC-4 · Layout and rendering

The [map worker](../src/workers/map.worker.ts) feeds ordered endpoints to [Dagre](../src/features/workspace/layout.ts). The renderer and layout share fixed 236 × 64 CSS pixel cards. Ranks fold onto bounded rows, with 56 px between columns and 88 px between vertical layers. Horizontal layout transposes rank order with 112 px between layers. Narrow vertical canvases use one column. Rounded orthogonal paths look for unoccupied channels between ranks. Parallel routes may still share segments, especially after dragging. Labels are tested against node rectangles and earlier labels. Initial fit favors readable text, so larger views can require panning. Explicit Fit shows all displayed nodes.

### ARC-5 and ARC-6 · Interaction and storage

Hover temporarily highlights neighbors. Selection locks the highlight. Focus and shortest paths reuse the graph network traversal before display limits. New views start with up to 36 items and can show up to 300 nodes and 600 wires. Search still covers the snapshot. Node and edge lists provide an accessible alternative. Enter selects a focused node and Shift+Enter drills in. Presentation steps through visible items. Escape exits fullscreen.

Projection and BFS are linear in vertices and edges for a fixed view, excluding path parsing, layout and sorting. Cached projection excludes transient selection. A ten-entry worker cache keys positions by direction, screen class, membership and ordered endpoints. Superseded requests coalesce or terminate after a short grace period. Replies carry sequence IDs. Closing the map terminates its worker. The 20-second execution budget begins after worker readiness.

[Map state](../src/features/workspace/map-state.ts) validates filters, position overrides, viewport and up to 12 named views in the existing account, repository and snapshot scoped map record. The analysis completion stamp rejects outdated layouts. Only explicitly saved imports persist view data. Memory-only imports have no saved-view writes. No schema migration or provider request is needed.

[Local exports](../src/features/workspace/map-art.ts) draw a standalone vector diagram or rasterize it using browser canvas. PNG is bounded by 8,192 pixels per side and 16 million pixels total. JSON includes displayed groups and their original records. Exports can include identifying names and evidence. Nothing is uploaded. [Source navigation](../src/features/workspace/source.tsx).

## Phase 8 · Source navigation

[Inspect](../src/features/workspace/inspect.tsx) retains one [editor session](../src/features/workspace/source.tsx) for the current project. Tool changes release the Monaco view and its model. Tabs hold positions, never a second copy of each document. Only the active file is modeled. The project already holds accepted strings within import limits. Language labels come from ingestion. Inert tokenization stays local and other formats can use plain text. No TypeScript server, imported plugin or remote source loader runs.

The semantic index resolves exact identifier positions, including aliased references. Hover, occurrences, peek and reference lists use the same declaration ID. Incoming and outgoing edges link separately to endpoints and evidence. A file or symbol jump requests a vertex in the All projection. Returning through Architecture retains that map. Text matching runs in a fresh [worker](../src/workers/search.worker.ts) per debounced query. Code Explorer includes the self-contained worker functions in its own bundle. Each worker starts from a local Blob URL using only application code. Queries and files arrive as structured messages after readiness. Completion and cancellation release the worker and revoke its URL. Invalid, superseded and timed-out work cannot publish late results.

## Phase 9 · Local impact jobs

The imported workspace opens [Review](../src/features/workspace/review.tsx) from the tool bar, source or architecture.  A validated active graph is the head. The optional base comes from saved history for the same repository and requires its own compatible analysis. GitHub identity uses owner and name. ZIP identity uses the archive name. Confirm the revisions before treating a same-name upload as a successor.

The [impact worker](../src/workers/impact.worker.ts) owns comparison and propagation. Only a fresh comparison needs both file bodies. A selection can reuse fingerprints' change records while the analysis stamps match. Cancellation terminates the job, suppresses late replies and aborts an active cache write. Results publish together. Base source, graph and dependency views retain that revision. The diagram reuses Phase 7 layout and React Flow on the inspected paths. Monaco uses a bundled local worker for the side-by-side diff. The [export worker](../src/workers/impact-export.worker.ts) serializes local evidence. Browser print supports Save as PDF. Exports include private names and paths and must be reviewed before sharing.

## Phase 10 assistant boundary

Questions use assistant.worker.ts and the current semantic graph. Optional saved history is scoped to account, repository and snapshot. No revision is approved for live generation. The server fails closed even if deployment flags remain set.

## Phase 11 · Quality data flow

The semantic worker collects function counters in the existing declaration traversal, scans file trivia and token windows, then joins runtime edges and SCCs after graph construction. The existing cancellable job publishes Result.quality with the semantic snapshot. The q11.0 engine suffix invalidates old records. The existing IndexedDB transaction saves metrics only for saved projects under account, repository, snapshot, manifest and engine checks. No schema change. Memory-only imports remain ephemeral.

The imported workspace uses debt.tsx with the existing source and architecture callbacks. Threshold changes filter cached measures in memory and reset on leaving the dashboard. quality.worker.ts serializes all findings with current limits for local downloads or text-only printing. Exported reports contain identifiers and paths. Review before sharing.

## Phase 12 · Local test intelligence

The semantic worker discovers test registrations before graph construction. Engine suffix tests12.0 invalidates stale semantic records and dependent impact keys. Saved imports reuse IndexedDB semantic records (including testFiles) and Phase 9 impact paths keyed by both revisions and settings. No separate copy of these records or storage migration is needed. Memory-only imports remain ephemeral.

Test Intelligence and Impact Analyzer share the selection, comparison and navigation state in review.tsx. The test-selection worker ranks one side at a time, parses optional coverage and renders exports. Ranked views are recomputed from cached evidence. Coverage files and coverage-assisted rankings are never persisted. The base view uses its own source navigator. The head checklist is separate. Unmounting or replacing a job terminates the worker. No test runner or external processing is involved. See [coverage and use](TEST_INTELLIGENCE.md).

## Phase 13 · Local documentation

The imported workspace launches publisher.tsx with the selected project, semantic result and optional completed impact or recommendation context. The documents worker builds bounded sections and six edge projections. One sanitized model supplies Mermaid source and a separate SVG representation. No imported diagram, template or runner is evaluated. The main thread retains the edited Markdown and renders an escaped heading, list and paragraph subset inside a sandboxed frame. Print uses that frame. ZIP assembly uses the existing zip.js dependency in the worker.

Only explicit saves use [IndexedDB v8](DATABASE.md). The imported publisher has no generation API connection.

## Phase 14 · Workspace extensions

The importer delegates public PR reads to revisions.worker. The imported workspace lazy-loads extension dialogs and uses a cancellable revision job for historical reads and comparisons. Local versions use scoped IndexedDB. Public commit trees are requested explicitly and stay in memory. Semantic workers plan reuse before indexing. Rules, reading order and static traversal consume analyzed data without running project code. See [advanced tools](ADVANCED_TOOLS.md).

## Phase 15 · Verification

A semantic baseline must match its own stored manifest and contain each supported path exactly once before incremental reuse. Graph restore checks node key uniqueness, site membership and integral offsets. Revision worker lifecycle follows the active job identity. Time Machine keeps at most four additional fetched commits per open tool and stops after 100 commit pages. Cross-version cycle comparison indexes membership with sets.

## Worker startup and execution budgets

Downloads can outlast a computation budget on slow connections. The [execution timer](../src/features/workspace/execution-budget.ts) starts once, after a worker signals readiness, and stops on completion, cancellation, failure or cleanup. ZIP extraction gets 30 seconds after loading the reader. Semantic analysis gets 90 seconds after loading the compiler and optional baseline modules. Architecture and impact layouts get 20 seconds per layout after graph initialization. The map retains the latest settings while waiting and runs one layout at a time.

Dependency queries, local assistant retrieval, quality, impact, exports, regression selection, revisions and documentation have no application timer that charges worker startup. Monaco's diff computation limit applies inside the editor and its cleanup timer runs on navigation. Repository search uses a local Blob worker. GitHub fetch deadlines remain separate. Web worker bundles still require connectivity on a cold cache. Network failure or browser cancellation can interrupt loading.
