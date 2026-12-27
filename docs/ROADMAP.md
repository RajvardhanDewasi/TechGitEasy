# Delivery roadmap

Work in numerical order without calendar deadlines. [Progress](PROGRESS.md) is the status record. [Requirements](PRD.md) define the product and [testing](TESTING.md) defines evidence. Phase 9 is the engineering MVP, Phase 13 completes the main feature set and Phase 14 is optional. Validation, deployment and academic submission still follow a documented Phase 14 deferral.

At every gate read [AGENTS.md](../AGENTS.md) and the [specification](../TechGitEasy_Specification.md), inspect the workspace, define expected outcomes, test the smallest increment, fix issues and update affected documentation. Record actual results, pending external checks and a Conventional Commit suggestion. Stop before the next phase. No publication or service setup is implied by this plan.

## Phase 0 · Planning and architecture

Turn the proposal into a reviewable design and an independent answer key.

| Gate | Plan |
|---|---|
| Prerequisites | Read the entire specification and inspect the existing repository. |
| Dependencies | Original brief, user constraints and official provider documentation only. |
| Tasks | Define scope, workflows, privacy, evidence, algorithms, UI, storage, APIs, cost, evaluation and phased acceptance. Hand-label PaperTrade A and B. |
| Deliverables | AGENTS.md, README.md and twelve linked documents under docs/. |
| Testing | Check links, contracts, phase coverage, shared limits, fixture edges and reachability. Verify the original specification and repository scope. |
| Acceptance | A portfolio edit has a written, traceable answer before coding. Credentials, services, dependencies and application files remain untouched. |

- [x] Record decisions and open questions
- [x] Verify the documentation set and log results

## Phase 1 · Project initialization and technical foundation

Prove a browser worker can analyze linked code in a production build.

| Gate | Plan |
|---|---|
| Prerequisites | Phase 0 verified and explicit instruction to start Phase 1. |
| Dependencies | Windows 11, npm, compatible stable Next.js/React, Node 24.x target, strict TypeScript, ESLint and Vitest. |
| Tasks | Check release peers, licenses and compiler API. Initialize in place without overwriting documentation. Establish module boundaries, lockfile, ignore rules, development and check scripts. Load a minimal two-file worker example. |
| Deliverables | Runnable skeleton, worker proof, smoke test, reproducible setup and scripts. |
| Testing | Clean install, lint, typecheck, unit test and production build. Serve locally, verify real worker chunk, parse two fixtures and resolve the import without secrets. Seek separate authorization for the early Vercel preview. |
| Acceptance | Production UI receives the correct two-file result with no Node filesystem or secrets in the worker. Record preview evidence or pending authorization. |

- [x] Verify production worker round trip
- [x] Document exact versions and commands

## Phase 2 · UI/UX and design system

Make the evidence workflow navigable with keyboard and pointer.

**Complete for Guest Mode.** The user authorized 2D–2H together with separate checkpoints. The example uses reviewed source and sample relationships. Production engine phases remain open.

- [x] **Phase 2A** — Brand identity and reusable design system
- [x] **Phase 2B** — Public landing page and interactive hero experience
- [x] **Phase 2C** — Application workspace and navigation
- [x] **Phase 2D** — Repository dashboard and import interface
- [x] **Phase 2E** — Architecture graph and code explorer interface
- [x] **Phase 2F** — AI assistant and impact analysis interface
- [x] **Phase 2G** — Remaining application pages and settings
- [x] **Phase 2H** — Responsive refinement, accessibility and interaction polish

2A supplied the development showcase and reusable components. 2B added the public home, interactive graph and PaperTrade examples. The worker demonstration remains at `/sandbox`. See [verified results](PROGRESS.md). Phase 2C added the persistent Guest Mode workspace with URL-based sample navigation. 2D–2H delivered the sample workflows, reports, preferences and responsive verification. See the [frontend handoff](FRONTEND_HANDOFF.md). Phase 3 was subsequently authorized as one five-part cycle.

| Gate | Plan |
|---|---|
| Prerequisites | Phase 1 production shell verified. |
| Dependencies | Design tokens, Tailwind, selected shadcn/ui components, Lucide and accessible component/browser tests. |
| Tasks | Build distinct home and workspace shell, dashboard, tree, collapsible panels, palette, themes and meaningful states. Label all sample data. |
| Deliverables | Responsive shell and reusable controls with a working sample navigation path. |
| Testing | Test focus order, keyboard-only route, narrow screens, contrast, reduced motion and loading/error states. |
| Acceptance | A keyboard user opens a labeled example and returns without losing focus. Unavailable actions are hidden or explained. |

- [x] Verify both themes and small screens
- [x] Record interaction tests

## Phase 3 · Local storage, authentication and database

Keep the default session local and make optional summaries private to their owner.

| Gate | Plan |
|---|---|
| Prerequisites | Phase 2 shell and data boundaries reviewed. |
| Dependencies | The explicit Phase 3 brief orders Prisma, GitHub OAuth, IndexedDB, persistence and API verification sequentially. |
| Tasks | Implement memory and saved stores, migrations, erasure, optional login and server ownership checks. Add approved summary and budget tables. |
| Deliverables | Versioned stores, optional account routes and migration/retention notes. |
| Testing | Exercise eviction, interrupted writes, no-secret mode, two-user isolation, duplicate writes and independent local/cloud deletion. Use isolated integrations and distinguish live checks. |
| Acceptance | Signed-out work survives optional service outages. No unauthorized read or write succeeds. Cloud work lacking verification stays explicitly pending. |

- [x] 3A · Validate Prisma, generate the client and apply the migration in isolated PostgreSQL
- [x] 3B · Implement GitHub OAuth and database sessions with a guest fallback
- [x] 3C · Verify opt-in IndexedDB save, rollback, scoped reads and erasure
- [x] 3D · Connect profile preferences, dashboard and repository management
- [x] 3E · Verify API validation, ownership and transaction boundaries locally
- [ ] Verify live Neon deployment of the migration, pooled connectivity and two GitHub logins after [external setup](ENVIRONMENT_SETUP.md)

Phase 3 implementation ends here. The [handoff](BACKEND_HANDOFF.md) identifies pending provider verification. Phase 4 was subsequently authorized as a single cycle.

## Phase 4 · Repository ingestion

Produce safe, repeatable inputs without running projects.

| Gate | Plan |
|---|---|
| Prerequisites | Phase 3 storage lifecycle and worker contract available. |
| Dependencies | Reviewed browser ZIP reader, public GitHub REST, frozen PaperTrade input design. |
| Tasks | Create inert sample snapshots, implement streamed ZIP screening, public URL and ref validation, SHA pinning, manifest hashing, metadata detection, progress, cancellation and reimport. |
| Deliverables | Normalized file maps, source selection, skip diagnostics and version identity. |
| Testing | Test limits and one-over inputs, ignored bytes, unsafe paths, duplicate entries, CORS, rate denial, truncated trees, cancellation and network privacy. |
| Acceptance | Valid sample and ZIP imports agree. Supported public import is pinned. Unsafe or incomplete input cannot silently become ready. |

- [x] 4A · Verify public preview, immutable revision and real GitHub retrieval
- [x] 4B · Verify browser ZIP extraction, safeguards and cancellation
- [x] 4C · Verify shared filtering, paths, text and content hashes
- [x] 4D · Verify language, framework and package evidence
- [x] 4E · Verify scoped persistence, history and optional metadata isolation
- [x] 4F · Verify all three input paths, search, reload, deletion and ZIP fallback

See [ingestion](REPOSITORY_INGESTION.md) and the [analysis handoff](ANALYSIS_ENGINE_HANDOFF.md). Phase 5 was authorized as one cycle.

## Phase 5 · AST parsing and semantic analysis

Find scoped declarations and resolve supported source references.

| Gate | Plan |
|---|---|
| Prerequisites | Phase 4 normalized snapshots and diagnostics. |
| Dependencies | Worker-compatible TypeScript API, virtual host, no default libraries and safe config subset. |
| Tasks | Extract symbols, aliases, imports, exports, calls, JSX, methods, routes, source spans and parser diagnostics. Provide syntax-only fallback. |
| Deliverables | Versioned symbol/reference index and supported-construct matrix. |
| Testing | Test TypeScript, JavaScript, JSX, TSX, path aliases, barrels, identical names, Unicode, missing types, malformed input and resource fallback. |
| Acceptance | Same names remain distinct. Renamed calls reach P2–5 with accurate source ranges. Unresolved calls stay explicit. |

- [x] 5A · Verify virtual host isolation and compiler loading
- [x] 5B · Exercise recovery and UTF-16 spans
- [x] 5C · Distinguish duplicate and nested symbols
- [x] 5D · Follow the S7 alias to P2–5 and preserve uncertainty
- [x] 5E · Verify framework and ORM candidates
- [x] 5F · Exercise saved and memory paths, navigation and cancellation
- [x] 5G · Review [supported cases](SEMANTIC_ANALYSIS.md) and [evaluation](ANALYSIS_EVALUATION.md)

Phase 6 consumes the [graph handoff](GRAPH_ENGINE_HANDOFF.md).

## Phase 6 · Dependency and knowledge graph

Turn references into traceable, queryable relationships.

| Gate | Plan |
|---|---|
| Prerequisites | Phase 5 symbol index and frozen expected relationships. |
| Dependencies | Typed graph vocabulary, BFS, DFS, Tarjan, condensation, topological ordering and ranking rules. |
| Tasks | Build incoming/outgoing adjacency, evidence classification, separate file and call projections, diagnostics, cycle analysis and bounded shortest paths. |
| Deliverables | Graph index, queries, cycle groups and correctness tests. |
| Testing | Compare every labeled site in both snapshots. Cross-check generated small graphs with independent reachability and cycle checks. |
| Acceptance | Imports and calls each match 12 in A and 11 in B. X/Y and left/right cycles, unresolved sites and evidence classes agree with the fixture. |

- [x] Verify reciprocal adjacency and paths
- [x] Record mismatches and their resolution

Verified the labeled import and call sites in A and B, all 512 directed three-node graphs and a long chain. See [progress](PROGRESS.md) and [visualization inputs](GRAPH_VISUALIZATION_HANDOFF.md). Phase 7 consumes these records.

## Phase 7 · Interactive architecture visualization

Help users find a relationship without loading the entire graph into the canvas.

| Gate | Plan |
|---|---|
| Prerequisites | Phase 6 graph queries stable. |
| Dependencies | React Flow, reviewed ELK worker or documented fallback, accessible list controls. |
| Tasks | Add architecture, directory, file, function and API projections, grouped layout, search, zoom, minimap, filters, focus, legend and export selection. |
| Deliverables | Interactive graph, synchronized list and evidence inspector. |
| Testing | Test keyboard equivalence, grouping above 300 nodes, filtering, late layouts, cycles and selected-path preservation. |
| Acceptance | Expand and focus without losing the selected path. Initially render at most 300 nodes and preserve full query results. |

- [x] Check canvas and list parity
- [x] Verify layout cleanup and grouping

See the [Phase 8 handoff](CODE_EXPLORER_HANDOFF.md). Stop before Phase 8.

## Phase 8 · Source code explorer

Connect every supported finding to its original text.

| Gate | Plan |
|---|---|
| Prerequisites | Phase 7 selection and Phase 5 locations. |
| Dependencies | Lazy Monaco assets, read-only text fallback, local search and bounded reads. |
| Tasks | Add file tree, tabs, highlighting, breadcrumb history, global symbols, definitions, references and two-way graph navigation. |
| Deliverables | Read-only viewer and stable navigation history. |
| Testing | Test S7 to P2–5 and back, base/head separation, Unicode, missing files, mobile fallback, model disposal and no execution. |
| Acceptance | Selecting an edge opens its exact call site. Returning restores filter, position and revision. |

- [x] Verify round trip and keyboard access
- [x] Check mobile fallback and disposal

See [navigation tests](../tests/e2e/source.spec.ts) and [Phase 9 inputs](IMPACT_ANALYSIS_HANDOFF.md). Stop before Phase 9.

## Phase 9 · Change impact analysis

Deliver the core engineering MVP with versioned potential-impact paths.

| Gate | Plan |
|---|---|
| Prerequisites | Phases 6–8 verified, A and B available. |
| Dependencies | Bounded diff, version matching, incoming traversal and separate file fallback. |
| Tasks | Implement hypothetical function/file edits, version comparison, review reasons, old-only evidence, inference filters, partial warnings and impact export. |
| Deliverables | Impact view and reproducible report for selected changes. |
| Testing | Verify fixture distances, deleted fee, added rounding, comments, module edits, ambiguous matches, competing paths and caps. |
| Acceptance | Both versions support correct added, deleted and modified findings. Unrelated siblings stay outside semantic results. No guaranteed-failure claims. |

- [x] Demonstrate selection and comparison
- [x] Archive expected versus actual paths

See [impact evaluation](ANALYSIS_EVALUATION.md) and the [next handoff](AI_ASSISTANT_HANDOFF.md). Stop before Phase 10.

## Phase 10 · AI-powered repository intelligence

Add optional explanations grounded in approved sample evidence.

| Gate | Plan |
|---|---|
| Prerequisites | Phase 9 no-AI MVP and Phase 3 reliable ownership and counters. |
| Dependencies | Local search, approved manifest, session, verified model policy if live and provider doubles otherwise. |
| Tasks | Implement hybrid retrieval, consent, local history, cache, citation checks, transactional budgets, explicit generation and fallback. |
| Deliverables | Local question workflow and gated server adapter with eligibility record. |
| Testing | Check forbidden local uploads, stale IDs, invalid citations, duplicate requests, concurrent last slot, minute/day reset, provider 429 and disabled mode. |
| Acceptance | Unapproved requests never dispatch. Cached repeats dispatch zero times. Unknown references are rejected and graph remains usable under denial. Report live status separately. |

- [x] Prove quota and privacy controls with isolated provider and database tests
- [x] Record live eligibility or restricted fallback in [Gemini setup](GEMINI_SETUP.md)

## Phase 11 · Code quality and technical debt

Make maintenance review reproducible.

| Gate | Plan |
|---|---|
| Prerequisites | Phase 10 gate recorded and stable AST/graph metrics. |
| Dependencies | Documented counting rules and bounded token matching. |
| Tasks | Compute complexity, length, coupling, cycles, unused exports and duplicate candidates. Show sources, thresholds and review prompts. |
| Deliverables | Quality panel with method descriptions and versioned metrics. |
| Testing | Test branches, nested functions, duplicate windows, type-only exclusions and known framework entry points. |
| Acceptance | Calculation scores 2, formatter scores 1, unusedLabel is a candidate and every displayed metric has a definition. |

- [x] Compare hand counts and outputs
- [x] Review uncertainty labels

See [evaluation](ANALYSIS_EVALUATION.md) and [Phase 12 inputs](TEST_INTELLIGENCE_HANDOFF.md).

## Phase 12 · Intelligent test recommendations

Prioritize runnable tests using explainable evidence.

| Gate | Plan |
|---|---|
| Prerequisites | Phase 11 complete and versioned impact paths stable. |
| Dependencies | Jest/Vitest detection, optional bounded per-test range import, historical snapshots. |
| Tasks | Map callbacks to tests, validate coverage, tier candidates, compare historical evidence and export checklist with full-suite reminder. |
| Deliverables | Test view with reasons, runnable and historical groups, and evaluation inputs. |
| Testing | Run all fixture ranking scenarios, aggregate coverage denial, stale manifest, deletion, missing tests and tie ordering. |
| Acceptance | T ranks first for the A calculation. A evidence is stale on B and O stays historical. No repository tests execute in the app. |

- [x] Verify static and coverage-assisted order
- [x] Document [coverage limitations](TEST_INTELLIGENCE.md)

See [evaluation](ANALYSIS_EVALUATION.md) and [Phase 13 inputs](DOCUMENTATION_ENGINE_HANDOFF.md).

## Phase 13 · Automated documentation and reporting

Complete the main capstone feature set with reproducible exports.

| Gate | Plan |
|---|---|
| Prerequisites | Phase 12 evidence and metric contracts complete. |
| Dependencies | Local Markdown, escaped Mermaid text, print styles and optional gated prose. |
| Tasks | Assemble README, architecture, API, function, onboarding, quality, impact and test sections. Add preview, redaction and print output. |
| Deliverables | Deterministic Markdown, diagram and PDF-compatible print reports. |
| Testing | Compare golden sections, escaped hostile labels, missing evidence, both revisions and offline generation after asset loading. |
| Acceptance | Every report identifies snapshot, mode, warnings and evidence. Structural output works without AI. |

- [x] Inspect printable and Markdown output
- [x] Check source links and sanitization

See [local documentation](DOCUMENTATION.md) and the [core feature audit](CORE_FEATURE_AUDIT.md).

## Phase 14 · Optional advanced integrations

Select only extensions justified by evidence, scope and available resources.

| Gate | Plan |
|---|---|
| Prerequisites | Phase 13 complete and explicit extension choice or documented deferral. |
| Dependencies | Per-extension feasibility, privacy, cost, rights and disable switch. |
| Tasks | Review incremental indexing, read-only PRs, history, architecture rules, VS Code, language adapters, imported traces and collaboration separately. Build only authorized options. |
| Deliverables | Extension decision record and any approved isolated increment. |
| Testing | Compare incremental and clean graphs, verify adapter fixtures or role revocation as applicable. Recheck core behavior with extensions disabled. |
| Acceptance | Each adopted extension has a fixture, tests, cost review and off switch. Explicit deferral satisfies this optional gate. |

- [x] Record [adopted and deferred options](ADVANCED_TOOLS.md) for 14A–14G
- [x] Confirm unaffected core workflow

## Phase 15 · Testing and performance optimization

Measure correctness, resource use and research outcomes on controlled inputs.

| Gate | Plan |
|---|---|
| Prerequisites | Phase 14 decision recorded, baseline feature set frozen. |
| Dependencies | Licensed evaluation projects, independent labels, trusted runner, target device matrix and pilot. |
| Tasks | Freeze thresholds and budgets after pilot. Evaluate parser, impact, test selection, usability, security, accessibility and eligible AI. Profile and fix bottlenecks. |
| Deliverables | Reproducible measurements, regression suite, limitations and revised capacity guidance. |
| Testing | Run the full test matrix, repeat cold and warm measurements, compare equal-budget methods and rerun after fixes. |
| Acceptance | Results trace to runs, misses and excluded cases are visible, privacy gates pass and capacity claims match measured devices. |

- [x] Publish sanitized results in [production readiness](PRODUCTION_READINESS.md)
- [x] Reverify regressions and [record open risks](TECHNICAL_AUDIT.md)

## Phase 16 · Deployment and production readiness

Run an authorized academic demo independently of the development machine.

| Gate | Plan |
|---|---|
| Prerequisites | Phase 15 gates and explicit permission for external publication. |
| Dependencies | Current Vercel Hobby eligibility, release revision, optional isolated service configuration and rollback plan. |
| Tasks | Recheck terms, budgets and notices. Build no-secret preview first, verify optional flags, secure callbacks and migrations, then release when authorized. |
| Deliverables | Verified deployment, environment inventory without secrets and operating checklist. |
| Testing | Smoke-test worker, source, ZIP, cancel, comparison, export and deletion from a clean second device. Check logs, network, quotas and fallback. |
| Acceptance | Second device completes the demo with developer laptop off. No paid dependency or unauthorized transfer. Record any disabled integration. |

- [x] 16A · [Prepare the controlled guest preview locally](VERCEL_SETUP.md)
- [ ] Record release and verification evidence
- [ ] Verify rollback and cost monitoring

## Phase 17 · Academic documentation and research evaluation

Prepare a defensible report and viva.

| Gate | Plan |
|---|---|
| Prerequisites | Phase 16 release evidence and Phase 15 experiment records. |
| Dependencies | Literature review, citation checks, university format and sanitized results. |
| Tasks | Explain design, related tools, research question, baselines, results, limitations and future work. Prepare slides, reproducibility appendix and demo script. |
| Deliverables | Final report, references, slides, evaluation tables and viva walkthrough. |
| Testing | Trace every result to a run. Rehearse sample, S7 navigation, comparison, test rank, AI-off export and one missed dynamic edge. Check attribution. |
| Acceptance | Every claim is measured, cited or marked proposed. A reader can reproduce the method and understand negative findings. |

- [ ] Audit evidence and references
- [ ] Rehearse demonstration and limitations
