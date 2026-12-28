# Project progress

**Current checkpoint · Phase 16A.** [Vercel preparation](VERCEL_SETUP.md) complete locally. No deployment authorized.

**Previous checkpoint · Phase 4.** See [ingestion](REPOSITORY_INGESTION.md) for manual verification and [analysis handoff](ANALYSIS_ENGINE_HANDOFF.md) for the next boundary. Live public reads and local ZIP imports verified. The configured database passed its read-only connectivity check. The new migration and authenticated writes were tested only in isolation. Phase 5 requires separate authorization.

## Phase register

| Phase | Outcome | Status |
|---|---|---|
| 0 | Planning and architecture | Complete |
| 1 | Project initialization and technical foundation | Complete |
| 2 | UI/UX and design system | Complete · 2A–2H in Guest Mode |
| 3 | Local storage, authentication and database | Local implementation complete · live checks pending |
| 4 | Repository ingestion | Implemented · public GitHub and ZIP verified |
| 5 | AST parsing and semantic analysis | Implemented · [local engine](SEMANTIC_ANALYSIS.md) |
| 6 | Dependency and knowledge graph | Implemented · local worker and list explorer |
| 7 | Interactive architecture visualization | Implemented · imported maps and evidence list |
| 8 | Source code explorer | Implemented · local navigation and worker search |
| 9 | Change impact analysis | Implemented · local evidence and snapshot comparison |
| 10 | AI-powered repository intelligence | Implemented with restricted fallback |
| 11 | Code quality and technical debt | Implemented |
| 12 | Intelligent test recommendations | Implemented |
| 13 | Automated documentation and reporting | Implemented with bounded local reports |
| 14 | Optional advanced integrations | 14A–14G implemented |
| 15 | Testing and performance optimization | Local verification, hosted checks blocked |
| 16 | Deployment and production readiness | 16A prepared locally, publication pending |
| 17 | Academic documentation and research evaluation | Pending |

Follow the [roadmap](ROADMAP.md) in order. Each phase ends with evidence, an updated entry here, relevant design updates and a commit suggestion. Stop before the next phase.

## Phase 0 record

**Starting state.** The workspace at `172196e` contained only [TechGitEasy_Specification.md](../TechGitEasy_Specification.md). It was read in full and preserved. The accompanying request expands the planning set to 14 files. The specification's `docs/` directory convention governs their paths.

| Completed work | New files |
|---|---|
| Persistent rules and project overview | [AGENTS.md](../AGENTS.md), [README.md](../README.md) |
| Scope, product gates and interface guidance | [PRD](PRD.md), [Design system](DESIGN_SYSTEM.md) |
| Components, storage, HTTP and worker contracts | [Architecture](ARCHITECTURE.md), [Database](DATABASE.md), [API](API.md) |
| Independent expected graph, analysis and evaluation | [Reference fixture](REFERENCE_FIXTURE.md), [Algorithms](ALGORITHMS.md), [Testing](TESTING.md) |
| Compatibility, license and cost review | [Decisions](DECISIONS.md), [Deployment](DEPLOYMENT.md) |
| Phase gates and working record | [Roadmap](ROADMAP.md), this file |

### Decisions carried forward

- Default to memory-only local analysis with optional IndexedDB. Keep local/private code and evidence on the device. Cloud identity and approved public summaries are optional.
- Use a worker-hosted virtual TypeScript program. Keep semantic evidence separate from file fallback, inferred routes and observed per-test coverage. Compare base and head independently.
- Use a labeled sample and ZIP first. Public REST import must prove completeness. Never require a paid service, remote AI or an always-on laptop.
- The general demo has remote AI disabled. An eligible restricted public sample may use it only after explicit review, server verification and atomic budget reservation.
- Phase 9 demonstrates core impact analysis. Phase 13 completes the main feature set. Record a Phase 14 decision even if all optional extensions are deferred.

### Verification record

The scope of these checks is planning material only. Do not treat paper expectations as measured analyzer results.

| Check | Outcome |
|---|---|
| Manual review | Compared the original brief with the product, deployment, privacy, analysis and phase plans. Reviewed official sources linked in the decision and deployment records. |
| PaperTrade consistency | Recalculated reachability from both written edge tables. Imports and calls each total 12 in A and 11 in B. File and function cycles, nine version-specific impact cases and specified test orders agree. |
| Proposed colors | Calculated 42 text or control foreground/background contrast pairs across both palettes. All meet the proposed 4.5:1 text or 3:1 control threshold. Rendered UI remains untested. |
| Documentation validation | Checked the 14-file inventory, 72 relative links, 52 Markdown tables, balanced fences, two JSON examples, worker and HTTP names, shared limits, all 18 phase gates and matching progress entries. The original specification's SHA-256 digest is unchanged. |
| Application checks | Lint, typecheck, test and build are inapplicable. No package manifest or app exists. Mermaid diagrams and illustrative Prisma models have no runtime validation yet. |

### Known issues, blockers and pending decisions

| Risk | Next evidence or decision |
|---|---|
| Compiler release transition and worker bundling | Phase 1 must verify a stable JS compiler API and actual production worker load. Node 24.x is the target. No dependency pins yet. |
| Auth.js installation guidance uses a beta | Phase 3 must verify a maintained stable adapter and transaction-capable Prisma driver before cloud activation. |
| Public import quota, archive limits and device memory | In Phases 4–5 test safe extraction and syntax-only fallback. Revisit capacities with Phase 15 measurements. |
| Dynamic calls, missing types and test coverage granularity | Report unknowns and benchmark supported patterns. Require revision-specific per-test observations for coverage promotion. |
| AI audience, provider terms, model and quotas | Live generation is blocked until eligibility, free access, safe token counting and limits are verified. This does not block the local workflow. |
| External release and research evidence | Authorization required before any preview or publication. Project license, evaluation corpus, pilot thresholds and provider retention review remain open. |

**No technical blocker identified for starting local Phase 1 after approval.** Hosted or live integrations remain unverified. No deadline is assumed.

## Phase 0 handoff

Wait for explicit Phase 1 instruction. Then reread the required documents, check current stable compatibility and initialize the smallest npm foundation in place. The first technical proof is a production browser worker parsing two linked files without secrets. Do not begin UI product features in that phase.

Suggested Phase 0 commit — `docs: establish TechGitEasy architecture, roadmap and reference fixture`

## Phase 1 record · 2026-12-23

Explicitly authorized initialization and local browser proof only, starting at `0cf81fb`. Preserved the specification, instructions and Phase 0 records. Added the npm project and lockfile at the root with strict TypeScript, App Router, Tailwind, shadcn configuration, lint, format and test infrastructure. Added `.env.example` and ignore rules. No secrets required.

- [x] Verify existing Phase 0 files, links, Git state and Node compatibility.
- [x] Provide responsive light and dark foundations, local theme switch, sample viewer, loading, error and 404 states.
- [x] Use a dedicated worker for real TypeScript parsing. Verify `summary.ts` line 1 imports `positionValue` from `portfolio.ts` line 1. Terminate on completion or cancel.
- [x] Verify local production and development behavior. No deployment or Phase 2 work.

[README](../README.md) covers setup and scripts. [Architecture](ARCHITECTURE.md) maps the files under src and tests. [Decisions](DECISIONS.md) records versions and trade-offs. Updated [testing](TESTING.md), [deployment](DEPLOYMENT.md) and [roadmap](ROADMAP.md) for this checkpoint.

| Verification | Observed result |
|---|---|
| `npm ci --no-audit --no-fund` and `npm ls --all` | Clean install and tree check exited 0. No incompatible ESLint peers. npm reports a deprecated transitive whatwg-encoding package and marks two optional Sharp WASM-related packages extraneous on this Windows install. |
| `npm run lint`, `npm run typecheck`, `npm run format:check` | Passed after correcting a constant test expression. |
| `npm run test` | 13 passed across four files. |
| `npm run build` | Production build passed. Worker and compiler chunks separate from initial HTML. |
| `npm run test:e2e` | Two passed in development and two in production using installed Chrome. Initial sandbox run stalled during cleanup. Normal Windows process access allowed both complete runs. No demo console errors or hydration warnings observed. |
| Environment and Git | Checked ignore behavior for local environment files and the tracked-template exception. No credentials added. The Next.js generated agent blocks were disabled and the original instructions preserved. |

**Limitations.** Two fixed root-level files and a narrow named import match. No general semantic resolver, ingestion or persistence. The compiler download is deferred and still sizable. Other browsers, large inputs, live services and hosted assets are unverified. The Phase 0 risks above remain historical context.

**Phase 1 handoff.** Wait for explicit Phase 2 authorization. The production shell prerequisite is met. Recheck the design and roadmap before starting accessible sample navigation, responsive panels and the full design system. No technical blocker identified for local Phase 2.

Suggested Phase 1 commit — `feat: initialize TechGitEasy and verify browser worker analysis`

## Phase 2A record · 2026-12-23

Explicit scope was the brand, reusable UI library and development-only review surface, starting at `ee0114e`. The existing worker, parser, fixtures and Phase 1 tests are unchanged.

- [x] **Phase 2A** — Brand identity and reusable design system
- [x] **Phase 2B** — Public landing page and interactive hero experience
- [x] **Phase 2C** — Application workspace and navigation
- [x] **Phase 2D** — Repository dashboard and import interface
- [x] **Phase 2E** — Architecture graph and code explorer interface
- [x] **Phase 2F** — AI assistant and impact analysis interface
- [x] **Phase 2G** — Remaining application pages and settings
- [x] **Phase 2H** — Responsive refinement, accessibility and interaction polish

### Work and decisions

- Added original SVGs in `public/brand`, a favicon and React logo, local Geist fonts, shared dark and light tokens, saved system preference and a component library. See the [inventory](DESIGN_SYSTEM.md) and [package decisions](DECISIONS.md).
- Updated the root layout, configuration and sample header. The development link opens `/design-system`. Its 12 sections include keyboard search, sample controls, code references and static graph states.
- Added `tests/integration/design.test.tsx`, `tests/unit/contrast.test.ts` and `tests/e2e/design.spec.ts`. Fixed a reduced-motion hydration mismatch by deferring motion detection to explicit replay. Compared clipboard text after normalizing Windows line endings.

| Phase 2A checks | Verified result |
|---|---|
| `npm run lint`, `npm run typecheck` and `npm run format:check` | Passed |
| `npm run test` | 20 passed across six files, including 94 foreground, control and node contrast comparisons across two palettes |
| `npm run build` | Passed on Node 24.14.1 with Next.js 16.5.3 |
| Chrome `npm run test:e2e` in development | Five passed. Both palettes at widths 375, 768, 1024, 1440 and 1920 px, theme storage and OS updates, reduced motion, keyboard menu and dialog focus, command search, clipboard, form validation and worker results. No observed hydration or console errors in the tested flows. |
| Chrome with `E2E_PRODUCTION=1` | Three passed. Direct design-system URL returns 404, homepage preview link absent, worker demo and custom missing page operational. |

Screenshots are local, ignored files under `playwright-report/`. Desktop and mobile views were visually inspected. This verification is limited to Chrome and the specified cases. Full assistive technology and cross-browser validation remain open. The graph has no analysis engine and the preview makes no persistent changes beyond the theme. No deployment, commit or push.

**Phase 2A handoff.** The design prerequisites for Phase 2B were ready. The full Phase 2 acceptance criteria remain open through Phase 2H.

Suggested commit — `feat(ui): establish TechGitEasy brand and reusable design system`

## Phase 2B record · 2026-12-23

Started at `7ccaaf7`. The authorized public landing page and interactive sample are complete. Phase 2 remains open. No packages were added.

### Implementation and evidence

- Replaced `src/app/page.tsx` with a server-rendered home, metadata and anchored content. Added `landing.css`, `map.css` and `examples.css` under `src/app`. Updated the loading message, phase label, development showcase link and sandbox tests. Preserved the Phase 1 worker at `src/app/sandbox/page.tsx`. No worker, parser or transport changes.
- Added [landing components](../src/components/landing) for sticky navigation, the keyboard and touch graph, list and evidence, file and tab controls, capability examples, rounding simulation, sample questions, workflow, privacy, support, FAQ and footer. Extended [CodeBlock](../src/components/ui/developer.tsx) with optional one-based highlighting.
- The [projection](../src/components/landing/sample.ts) uses ten PaperTrade A vertices, eight resolved relationships and one inferred fetch. From `calculatePortfolioValue()`, traversal finds two direct consumers, three indirect, one additional inferred UI link and two tests among the consumers. The simulation isolates rounding. It does not run tests or compare the entire A and B snapshots. See [decisions](DECISIONS.md) and [design details](DESIGN_SYSTEM.md).
- Added [traversal tests](../tests/unit/traversal.test.ts) and [browser tests](../tests/e2e/landing.spec.ts). Updated `tests/e2e/demo.spec.ts` and `tests/integration/home.test.tsx` for the new parser route. Updated the [README](../README.md) and [roadmap](ROADMAP.md).

| Phase 2B checks | Verified result |
|---|---|
| `npm run lint`, `npm run typecheck`, `npm run format:check` | Passed |
| `npm run test` | 24 passed in seven files, including cycles, alternate seeds, inferred paths and related tests |
| `npm run build` | Passed. Static home and sandbox. The 3,462,275-byte compiler chunk was absent from the pre-rendered home HTML. |
| `PLAYWRIGHT_CHANNEL=chrome` and `npm run test:e2e` | 11 development tests passed, including the component showcase and existing worker checks |
| Same with `E2E_PRODUCTION=1` | Nine production tests passed, including the worker and development-only route isolation |

Chrome checked widths 375, 390, 768, 1024, 1280, 1440 and 1920 px. No horizontal page overflow or overlapping hero nodes were detected at those widths. Checks covered both themes, header navigation, graph selection, reset, touch, keyboard, four preview tabs, six capabilities, rounding, citations, nine FAQ disclosures, motion settling and reduced motion. No landing-page console errors, hydration problems, off-origin requests or worker launches were observed. Local screenshots under `playwright-report/` include `full-1440.png` and `full-375.png`. Visual review led to a local loading boundary, more compact desktop spacing and moving the selected calculation to the top of the phone graph.

**Limitations.** Verification used local Chrome with emulated mobile viewports. Other engines, physical devices, assistive technology and hosted performance remain unverified. GitHub actions were omitted after a signed-out 404. Repository imports, the full analyzer and live AI remain future work. No deployment, commit or push.

**Phase 2B handoff.** The public demo and shared components were ready for workspace navigation.

Suggested commit — `feat(landing): build interactive PaperTrade graph and guided product previews`

## Phase 2C record · 2026-12-23

Started at `304e8a9`. The guest workspace and navigation are complete. Phase 2 remains open. No dependencies were added.

### Implementation and evidence

- Added [workspace routes](../src/app/workspace) with a persistent layout, styles, loading, error and missing-page boundaries, four global pages and a validated repository view. The [route registry](../src/features/workspace/routes.ts) supplies the sidebar, breadcrumbs, active page, commands and eleven PaperTrade destinations.
- Added [workspace components](../src/features/workspace) for the shell, responsive navigation, repository selection, guest controls, shortcuts, preferences, recovery states and previews. The URL determines selection. Global pages clear it. The browser stores only sidebar and theme preferences.
- Updated `src/components/landing/navigation.tsx` to open the workspace from the public header. The hero still opens the interactive demo. Shared [sample identity](../src/config/sample.ts) with `src/components/landing/product.tsx` and reused the existing excerpts. Extended `src/components/ui/interactive.tsx` and updated the phase label in `src/config/app.ts`.
- Added [unit](../tests/unit/workspace.test.ts), [integration](../tests/integration/workspace.test.tsx) and [browser](../tests/e2e/workspace.spec.ts) coverage. Updated [landing tests](../tests/e2e/landing.spec.ts), [README](../README.md), [roadmap](ROADMAP.md), [architecture](ARCHITECTURE.md), [design system](DESIGN_SYSTEM.md) and [decisions](DECISIONS.md).

| Phase 2C checks | Verified result |
|---|---|
| `npm run lint`, `npm run typecheck`, `npm run format:check` | Passed |
| `npm run test` | 30 tests passed across nine files |
| `npm run build` | Passed with all eleven PaperTrade views generated |
| `PLAYWRIGHT_CHANNEL=chrome` and `npm run test:e2e` | 17 development tests passed |
| Same with `E2E_PRODUCTION=1` | 15 production tests passed, including the worker smoke test |
| Local development preview on port 3000 | All 15 workspace destinations, home, sandbox and design system returned HTTP 200 |

Chrome checks covered 375, 390, 768, 1024, 1280, 1440 and 1920 px. The dashboard fit without horizontal overflow. Checks included the persistent layout, active links, missing and unknown repositories, nested refresh, back and forward, theme and sidebar persistence, keyboard shortcuts, command filtering, focus return, touch navigation, long breadcrumbs and reduced motion. No console or hydration errors, external requests or worker launches were observed in the workspace tests. Local screenshots under `playwright-report/` include `workspace-1440.png`, `workspace-collapsed.png`, `workspace-palette.png`, `workspace-selector.png`, `workspace-mobile.png` and `workspace-light.png`.

**Limitations.** Chrome used emulated mobile viewports. Other engines, physical devices and assistive technology remain unverified. Only the bundled sample is available. Command search covers actions. Repository imports, storage, production analysis, graph and editor tools, symbol search, authentication and live AI remain future work. No deployment, commit or push.

**Phase 2C handoff.** The shell was ready for the repository dashboard and import interface.

Suggested commit — `feat(workspace): add guest navigation, repository context and command palette`

## Combined frontend cycle · starting at `be899aa`

Explicit instructions authorize 2D through 2H in sequence, with a checkpoint at each boundary. Phase 3 remains separate. The Phase 2C shell is intact. Plan and evidence targets follow.

- Shared data first. [PaperTrade adapter](../src/analysis/sample/repository.ts) reuses public A excerpts. The focused fixture test passed for file counts 15/14, imports and calls 12/11, the isolated cycle and the six consumers including the inferred component. Keep the one registered endpoint, three unresolved sites and zero added files in the frozen comparison.
- 2D — dashboard, repository browser, local validation and overview. Reject malformed URLs and oversized ZIP metadata.
- 2E — graph, source and dependency inspection. Follow an edge to its source.
- 2F — assistant, impact and ranking. Verify old and new evidence independently.
- 2G — quality, API, exports, preferences and help. Inspect generated content.
- 2H — integrated browser workflows, responsive review and release checks.

### Phase 2D checkpoint

Implemented the guest dashboard, in-memory visits, repository search, sorting and views, GitHub/ref and ZIP metadata checks, and snapshot overview. Typecheck, lint and 33 Vitest tests passed. The focused Chrome workflow passed after targeting the clear button precisely and allowing optional reuse of the existing local preview. No sentinel left the browser in that check. There is only one project to sort. Import processing is unavailable by design.

### Phase 2E checkpoint

Added lazy React Flow and Dagre, Monaco with local read-only tokens, a mobile line viewer, file and symbol search, adjustable panels, relationship filters and directional paths. Typecheck, lint and all 33 Vitest tests passed. Chrome selected a function, opened its declaration, changed and closed tabs, jumped to line 7, traced the route and returned to the graph. Browser sizing review follows in 2H.

### Phase 2F checkpoint

Added prewritten local Q&A with source citations, impact graphs and paths, side-by-side A/B comparison, per-version rankings and checklist export. Typecheck, lint and 35 Vitest tests passed including deletion, alias paths and A/B ordering. Chrome verified unsupported questions, citation → line 4 → impact → test export, then compared snapshots and found the two direct B tests. No runtime coverage, test execution or provider calls.

### Phase 2G checkpoint

Implemented quality and API inspection, six structural document types, five report categories, Markdown/JSON downloads, print layout, settings and help. Typecheck, lint and 37 Vitest tests passed. Chrome filtered findings and endpoints, opened evidence, checked downloaded Markdown and JSON, reloaded preferences and verified Monaco text size and missing-key recovery. PDF and visual checks follow in 2H.

### Phase 2H checkpoint

Reviewed desktop, light and emulated phone screenshots of all 15 destinations. Refined label sizing and contrast, resized the canvas on viewport changes, supplied explicit dimensions to restore the minimap and packed disconnected components into rows. Both graph orientations passed a collision test on the A and B inventories. Added touch source and graph list flows, keyboard export, focus return, responsive checks, tool preferences and reduced motion. The focused local keyboard check opened the overview with focus on main, returned to the dashboard link and reached Repositories on Tab. All five graph modes rendered and dragging changed a measured node position.

The final production build produced 21 static pages. The 2,782,284-byte Monaco implementation and 233,666-byte graph chunk were absent from the initial HTML references checked for home, dashboard and repository routes. Development inspection found no requests named for Monaco, Dagre or React Flow while on the dashboard. These bundle checks do not measure production latency.

### Changed files

- `package.json`, `package-lock.json`, `playwright.config.ts`, `src/config/app.ts` and `src/components/landing/sample.ts`. The original landing projection now lives under `src/analysis/sample` and is re-exported.
- [Data and calculations](../src/analysis/sample) — `repository`, `projection`, `paths`, `change`, `quality` and `documents`.
- [App routes](../src/app/workspace) — layout, tool styles, dynamic view dispatcher entry and settings route. [Workspace feature](../src/features/workspace) — common controls, session, pages, importer, validation, overview, links, tools, repository page, architecture, layout, canvas, code, Monaco, dependencies, assistant, impact, tests, quality, API, publications, settings, options, preferences, help and shell.
- Added `frontend.spec.ts`, `frontend.test.tsx` and unit tests for sample, import, change, documents and layout. Updated README, architecture, design system, decisions, testing, reference fixture, roadmap and progress. Created the [frontend handoff](FRONTEND_HANDOFF.md).

### Final verification · 2026-12-23

| Local check | Outcome |
|---|---|
| `npm run lint`, `npm run typecheck`, `npm run format:check` | Passed |
| `npm run test` | 40 passed across 15 files |
| `npm run build` | Passed, including all 11 PaperTrade destinations |
| `npm run test:e2e` with installed Chrome and `E2E_PREVIEW=1` | 24 development tests passed |
| `npm run test:e2e` with installed Chrome and `E2E_PRODUCTION=1` | 22 production tests passed, including the worker smoke test |

All 15 workspace pages passed the horizontal overflow checks at 375, 390, 768, 1024, 1280, 1440 and 1920 px. The reviewed routes produced no recorded page, hydration or console errors or off-origin HTTP requests in the responsive check. The browser suite captured 45 local screenshots covering dark desktop, light desktop and phone views, and generated a print PDF with navigation hidden. The report assertion now distinguishes the visible toast from its accessible announcement. Both complete suites passed again after the layout refinement.

**Gate.** Keyboard navigation into and out of the labeled sample, evidence list selection, report download, preferences, mobile tree, focus restoration and unavailable functionality meet the Phase 2 interface gate. Chrome viewport and touch emulation do not establish device, screen reader, cross-engine or hosted performance results. No real ingestion, production analysis, cloud setup, deployment, commit or push.

**Phase 2 handoff at that time.** Await explicit Phase 3 authorization. Begin with local opt-in storage and review the identity and ownership prerequisites in the handoff.

Suggested commit — `feat(workspace): connect PaperTrade exploration, impact analysis and reports`

## Phase 3 · 2026-12-24

The user authorized 3A through 3E in a single cycle, in that order. Started at `c6abcb2` with a clean worktree. Reviewed the specification, phase gates, frontend implementation, fixture, storage and trust boundaries. No real environment file was present. No deployment, external account creation, live migration, database reset, commit or push.

| Checkpoint | Expected result and outcome |
|---|---|
| 3A · database | Nine models, no source or provider token columns. Prisma 7.10.1 validation and generation passed without a service. Offline SQL generation needed a CLI datasource setting, supplied as a command-local unused loopback address. SQL applied to empty PGlite. Prisma deploy, nine-table read check and migration status passed separately in another ephemeral instance. |
| 3B · authentication | Stable NextAuth v4 authorization request uses read:user, state, S256 PKCE and the registered route shape. Isolated Auth.js checks verified CSRF, callback URL, minimal session and revocation. GitHub exchange awaits credentials. Missing configuration leaves guest mode usable. |
| 3C · storage | Explicit saves survive reload. Duplicate child rollback, two-user and guest separation, stale snapshots, corrupt records, eviction, report storage and scoped cleanup verified. Quota and migration error messages exercised using simulated failures. |
| 3D · persistence | Catalog, file inspector, last open, rename, confirmed removal, account settings and explicit preferences connected. Browser checks include local-only saving, credential-free fallback, mocked profile, expiry, cloud-only notice and sign-out switching back to guest data. |
| 3E · API | Isolated SQL verified owner-scoped CRUD, foreign-resource denial, validation, oversized bodies, stale account header, origin checks, freshness, nested writes and cascades. An initial development browser run timed out on the assistant draft before Send became active. Editability now waits for hydration. Full reruns passed. |

### File register

- **Configuration and documentation** · `.env.example`, `.gitignore`, `.prettierignore`, `eslint.config.mjs`, `next.config.ts`, `package.json`, `package-lock.json`, `AGENTS.md`, `README.md` and docs for API, ARCHITECTURE, DATABASE, DECISIONS, DEPLOYMENT, FRONTEND_HANDOFF, PROGRESS, ROADMAP and TESTING. Added ENVIRONMENT_SETUP and BACKEND_HANDOFF.
- **Database** · `prisma.config.ts`, `prisma/schema.prisma`, `prisma/migrations/migration_lock.toml`, `prisma/migrations/20261223000000_foundation/migration.sql`, `scripts/check-db.mjs` and `scripts/check-migration.mjs`.
- **Server and storage** · `src/server/{api,auth,db,http,identity,repositories}.ts`, `src/lib/metadata.ts`, `src/storage/local.ts` and the ten `route.ts` files in [src/app/api](../src/app/api), enumerated in [the handoff](BACKEND_HANDOFF.md).
- **UI** · `src/app/{landing.css,layout.tsx}`, `src/app/login/{page.tsx,login.tsx,login.css}`, `src/components/landing/navigation.tsx`, `src/config/app.ts`, `src/features/account.tsx`, `src/features/workspace/cloud.ts` and workspace `assistant`, `catalog`, `controls`, `device`, `navigation`, `pages`, `profile`, `publications` and `settings` TSX files.
- **Tests** · `tests/integration/backend.test.ts`, `tests/unit/local.test.ts` and `tests/e2e/persistence.spec.ts`.

### Results and remaining evidence

- Passed `npm run prisma:validate`, `npm run prisma:generate`, `npm run test:migration`, `npm run lint`, `npm run typecheck`, `npm run format:check` and `npm run test` (51 tests in 17 files).
- Passed `npm run build` (29 static pages generated) and `npm run test:e2e` in Chrome, 28 development tests and 26 production tests including the dedicated worker. The component showcase is development-only.
- Standalone `npm run db:check` reported missing DATABASE_URL and exited with status 1 as designed. Only the isolated database was connected. No Neon branch, live GitHub sign-in, hosted environment, real-device quota pressure or provider backup policy was verified. [Setup and live checklist](ENVIRONMENT_SETUP.md).
- Limits remain deliberate. Only PaperTrade A and B can be saved, the tools still use reviewed fixture data, browser-local partitions are unencrypted and appearance preferences apply to the entire browser profile. No real import, production analysis, AI calls or deployment.

**Next gate** · Keep provider checks visibly pending. Phase 4 is ready for separate authorization of local ingestion work. Suggested commit `feat: add optional GitHub sessions, scoped IndexedDB storage and repository metadata APIs`.

## Phase 4 · 2026-12-24

Started from clean `8cff3ef`. Authorization covers 4A through 4F in order. Retained the existing account configuration, workspace shell, worker sandbox and demo evidence. No user files, environment values, archives, downloaded projects or test artifacts were added to source control.

| Checkpoint | Work and evidence |
|---|---|
| 4A | Reviewed REST, browser CORS and quotas. Added preview, selected ref resolution, immutable tree and four concurrent raw reads. Tested slash branches, inaccessible projects, limits, cancellation, partial retrieval and truncation. A redirected is-odd URL returned 301 and was refused. Used the canonical public p-limit repository for the small JavaScript case. |
| 4B | Added lazy zip.js native stream extraction in a worker. Checked real ZIPs, empty input, invalid data, size, cancellation, wrappers and ignored bytes. A standalone file initially lost its name during wrapper removal. Limited stripping to paths with an actual directory. |
| 4C | Shared path validation and candidate filtering, UTF-8, line and byte counts, SHA-256 IDs, normalized tree, exclusions and diagnostics. Tested Unicode, Windows separators, collisions, limits, binary and nested content. |
| 4D | Added deterministic language statistics and manifest/config evidence. Verified monorepo fixtures, malformed and absent manifests, dependency sections and multiple technologies. |
| 4E | Added versioned Dexie tables, history, explicit scoped saves and deletion. Exercised duplicate, update, aborted save, reopening and account isolation. Added approved public metadata with nullable semantic metrics. The Prisma migration and CRUD tests passed in disposable PostgreSQL. |
| 4F | Connected import, catalog, dashboard, overview, Monaco, tabs and worker search. ZIP test verified two accepted and two skipped files, React and TypeScript evidence, a line 2 match, mobile width, refresh, digest and removal. Mocked sign-in exposed input loss during identity initialization. Controls now wait for scope resolution. Landing tests account for the existing sign-in link and graph mount. |

### Public network observations

Live Chrome imports completed without an OAuth token. A development run including preview, file retrieval, IndexedDB writes, reopen and deletion took 6.7 seconds for p-limit and 5.4 seconds for TriageDesk. The same run's synthetic ZIP case took 6.4 seconds including Monaco and browser navigation. These are individual end-to-end timings, not engine benchmarks.

| Repository and pinned revision | Discovered | Accepted | Skipped | Directories | Source and test lines |
|---|---:|---:|---:|---:|---:|
| [p-limit](https://github.com/sindresorhus/p-limit/tree/a8a6fbec4e0e866d6d779b10889bb4f5567e70eb) | 16 | 11 | 5 | 3 | 1,285 |
| [TriageDesk](https://github.com/RajvardhanDewasi/TriageDesk/tree/38f6ca41d37bf6c739955a2af5e1757287d494c7) | 152 | 129 | 23 | 24 | 11,045 |

### File register

- Added `src/ingestion/{github,zip,scan,analyze,messages}.ts`, `src/workers/import.worker.ts`, `src/features/workspace/{intake,inspect}.tsx`, `prisma/migrations/20261224000000_pending_metrics/migration.sql`, `tests/archive.ts`, `tests/unit/ingestion.test.ts`, `tests/e2e/ingestion.spec.ts`, `docs/REPOSITORY_INGESTION.md` and `docs/ANALYSIS_ENGINE_HANDOFF.md`.
- Updated package.json and lockfile, Prisma schema, application limits and flags, workspace tools CSS, catalog, cloud helper, controls, device settings, importer, Monaco, pages, validation, shared metadata, server repository service and local storage. Updated foundation, backend and landing regression checks. Updated README, PROGRESS, ROADMAP, ARCHITECTURE, DATABASE, API, TESTING, DECISIONS and both earlier handoffs.

### External boundary

`npm run db:check` reached the configured database and read all nine tables. The pg driver warned that future major versions may reinterpret sslmode settings. Recheck verify-full before upgrading. No live schema or data mutation was performed. Review the second migration and use `npm run db:deploy` on the intended database before real GitHub cloud writes. The existing account configuration was left intact. Live OAuth login and authenticated cloud mutations remain unverified. AI, private imports, semantic analysis and deployment were excluded.

### Final verification

`npm run lint`, `npm run typecheck`, `npm run format:check`, `npm run test` (63 tests across 18 files), `npm run build`, `npm run prisma:generate`, `npm run prisma:validate`, `npm run test:migration` and the read-only `npm run db:check` all passed. `npm run test:e2e` passed 30 development tests with authentication disabled for that process. Production Chrome with live GitHub reads passed 29 tests, including both public imports, source search, Monaco and deletion. One missing-provider case was skipped due to configured credentials and passed in development. The application build generated 29 static pages. Local documentation checks verified 238 links and paired fences. `git diff --check` passed.

Phase 4 ends here. [Phase 5 input contract](ANALYSIS_ENGINE_HANDOFF.md) is ready for separate authorization. Suggested commit `feat: import public GitHub repositories and local ZIP snapshots in browser workers`.

## Phase 5A–5G · 24 December 2026

| Checkpoint | Implemented and checked |
|---|---|
| 5A | Reused TypeScript 6.0.3 in a single-use browser worker. A virtual current directory fixed paths mappings without baseUrl. Tested root containment and local package entries. |
| 5B | Parsed eight extensions and retained diagnostics and half-open UTF-16 locations. Recovery against the deliberate error left independent files analyzable. |
| 5C | Scoped identifiers, parameters, signatures, modifiers and named or anonymous declarations. Nested shadowing and same-named methods have separate targets. |
| 5D | Compiler alias lookup, calls, references, imports, exports and navigation. S7 resolves to P2–5. Conflicting stars and type-only invocations remain unresolved. |
| 5E | Fixture evidence for React, Express, Next, request matches and Prisma candidates. No imported execution. |
| 5F | Dexie v3 rolled back a failed replacement. Fixed a lexical scope collision with partition keys. Verified Monaco locations, references, API handlers, scoped saves, refresh, cancellation and a separate memory-only syntax retry. |
| 5G | [Measured evaluation](ANALYSIS_EVALUATION.md) and production GitHub reads for TriageDesk and p-limit. No added packages, backend changes or hosted actions. |

**File inventory.** Added src/analysis/semantic/{model,host,declarations,references,frameworks,engine,index}.ts, src/workers/semantic.worker.ts, src/features/workspace/{semantic.tsx,use-analysis.ts}, tests/fixtures/semantic.ts, tests/unit/semantic.test.ts and tests/e2e/semantic.spec.ts. Updated src/storage/local.ts, src/features/workspace/{catalog,importer,inspect,intake,monaco,pages}.tsx and both ingestion test suites. Added SEMANTIC_ANALYSIS, ANALYSIS_EVALUATION and GRAPH_ENGINE_HANDOFF. Updated README, ROADMAP, PROGRESS, ARCHITECTURE, DATABASE, ALGORITHMS, DECISIONS, TESTING and ANALYSIS_ENGINE_HANDOFF.

**Verification.** Lint, typecheck, format:check, build, 70 tests in 19 files and the separate six-test semantic suite passed. Chrome development with auth disabled passed 31 tests. Production Chrome with LIVE_GITHUB passed 30 with the no-settings check skipped and covered in development. A subsequent targeted production run passed both semantic tests including the added memory-only case. Browser tests use a simulated authenticated session. Live OAuth and account writes remain unverified. No Neon change. The ZIP sentinel check found no outbound source request or console error. Browser test selectors were narrowed to distinguish duplicate UI text and the public test now returns to Overview before checking import statistics.

**Boundary.** Review [limitations](SEMANTIC_ANALYSIS.md) before interpreting the measurements. Check [graph inputs](GRAPH_ENGINE_HANDOFF.md) for the next separately authorized phase. Suggested commit `feat: analyze imported JavaScript and TypeScript snapshots in a browser worker`.

## Phase 6 · 24 December 2026

Implemented src/analysis/graph/{build,network,service}.ts, src/workers/dependency.worker.ts and src/features/workspace/graph-explorer.tsx. Updated the semantic model, reference classifier, analysis worker and controller, Inspect and local storage. Added tests/unit/graph.test.ts and tests/e2e/graph.spec.ts and extended ingestion tests. Updated README, roadmap, architecture, algorithms and this log. See [Phase 7 handoff](GRAPH_VISUALIZATION_HANDOFF.md).

| Source | Nodes | Relationships | IMPORTS | CALLS | Module / call cycle groups | Graph ms |
|---|---:|---:|---:|---:|---:|---:|
| Reference A | 53 | 80 | 12 | 12 | 1 / 1 | 6.20 |
| Reference B | 52 | 77 | 11 | 11 | 1 / 1 | 1.09 |
| p-limit a8a6fbec | 533 | 626 | 4 | 85 | 0 / 0 | 2.90 |
| TriageDesk 38f6ca41 | 2,513 | 3,215 | 145 | 510 | 0 / 5 | 7.70 |

Single runs on the [Phase 5 machine](ANALYSIS_EVALUATION.md). Graph construction includes cycle extraction and ranking, excludes compiler, transfer, UI and persistence. The fixture run used `npm run test -- tests/unit/graph.test.ts --reporter=verbose --silent=false`. Public projects used production Chrome with LIVE_GITHUB. Counts group repeated sites by endpoints, relation and layer. TriageDesk's 646 resolved invocations yielded 510 CALLS edges. Its partial semantic result left 2,243 unresolved graph sites including external calls and unmatched requests. Public graphs are smoke measurements without ground truth.

All 46 labeled import and call triples matched including their lines. Both versions retained the missing module and two unresolved dispatch calls, the X/Y and left/right cycles and four then three portfolio importers. The demo route excerpt lacks an Express declaration. It produced no handler edge until an isolated fixture variant supplied the factory on the blank lines. That variant checks R4 registration, U4 request and M4 model evidence. Actual PaperTrade data is unchanged. Tested reachability and SCCs against independent transitive closure for all 512 directed graphs on three nodes, including loops, and a 20,000-edge chain. No imported code ran.

Scope limits include source-only file nodes, snapshot-local inferred model names, named test callback candidates, no observed coverage and full rebuild on reanalysis. No new dependencies or server changes. Phase 7 visualization, impact and AI remain outside this phase.

Verification passed lint, typecheck, format:check, 77 tests in 20 files, production build and 33 development Chrome tests. Production Chrome passed 32 with one missing-settings check skipped and covered in development. A PaperTrade keyboard test timed out on the concurrent run and passed on the full standalone rerun without code changes. The ZIP graph test verified a reverse two-hop path, cycle inspection, line 3 navigation and restoration after cancellation. The first assertion compared two different DOM whitespace representations. Both reads now use rendered text. Verified 352 local links and git diff whitespace checks.

Suggested commit `feat: build and explore snapshot dependency graphs in browser workers`. Stop before Phase 7.

## Phase 7 · Interactive architecture maps

Added `scene.ts` and `map.worker.ts` for filtered projections and cached Dagre layout. The imported map, flow, state, styles and art modules reuse workspace layout and React Flow. Updated Inspect, Dependency Explorer, catalog, pages and local storage for evidence navigation, saved links and snapshot preferences. PaperTrade remains separate. Updated the README, roadmap, algorithm, architecture, database, testing and handoff documents.

Lint, typecheck, format check, production build and 79 tests in 21 files passed. All 34 development Chrome tests passed. Production Chrome passed including live p-limit and TriageDesk imports. Scene tests cover a 410-node graph, routing and label clearance. Ingestion tests cover stale writes and cleanup. The map browser test checks ZIP import, grouping, filters, paths, cycles, source line 3, saved state, local links, downloads, mobile navigation and a private-name network sentinel. Desktop and phone screenshot review led to vertical layout by default and recentering on resize. Leaving the map releases its worker and canvas while retaining navigation state.

The canvas and exports show up to 300 nodes and 600 links. Dense links can cross. Use All for exact vertex paths across groups. Durable links require a saved analysis in the same browser profile and partition. Reanalysis invalidates them. No new dependencies or server changes.

Suggested commit `feat: visualize imported snapshot graphs with interactive architecture maps`. Stop before [Phase 8](CODE_EXPLORER_HANDOFF.md).

## Phase 8 · Source explorer and semantic navigation

Added source.tsx, source-files.tsx, source.css, source-search.ts and search.worker.ts. Updated Inspect, Monaco, Symbols, catalog, pages and local storage. Imported projects now have resizable panels, pinned and reopened tabs, history, keyboard and mouse navigation, grouped search, local links and graph round trips. The existing Phase 5 index and Phase 6 evidence supply targets. No new dependencies, accounts, server migrations or changes to PaperTrade data. Updated README, architecture, database, testing, roadmap and the Phase 9 handoff.

Passed lint, typecheck, formatting, 81 tests in 22 files, production build and 37 development Chrome tests. Production Chrome passed 34 with one missing-settings case skipped and covered in development. The source and ingestion tests cover S7 → P2–5, duplicate names, unresolved sites, UTF-16 and CRLF, partition and stale-write checks, ZIP navigation, model replacement, returning to line 132, saved pins, local links and both public imports. Checked desktop and 390 px phone screenshots. Earlier checks exposed regex wrapping, ambiguous search locators, compressed search rows and a mobile scroll effect returning a promise. Fixed these and reran both full suites after a development hot reload interrupted the map test.

Limits include first match per line, 100 lines, 120 query units and 1.8 seconds per worker. Accepted strings already reside in the bounded project. Only the active file gets an editor model. Links need the saved local partition. Navigation depends on available semantic records and TriageDesk analysis remains partial. No claims of observed test coverage.

Suggested commit `feat: add snapshot-aware source exploration and semantic navigation`. Stop before Phase 9.

## Phase 9 · Change impact analysis

Added src/analysis/impact for structural comparison, reverse traversal, typed jobs and report serialization. Integrated Review, impact results, map and diff components with Inspect, ImportedMap and Source. Added local impact, export and Monaco workers. IndexedDB v6 caches completed traces by analysis and settings. Updated README, architecture, algorithms, database, evaluation, testing, roadmap and the next phase handoff. No new dependencies, server changes, AI calls or sample data changes.

The [evaluation](ANALYSIS_EVALUATION.md) records 20 true positives, zero false positives and ten missed API and UI paths on the original ambient fixture. The existing explicit Express variant recovered all 30 labels. Review priority uses transparent rules. File imports remain weak evidence. Test files are candidates only. Comparison needs two saved and analyzed revisions of one repository. Exact unique hashes support file moves and unique structural matches support declaration renames. Ambiguous changes require review.

Added impact unit and browser tests and extended ingestion checks. Lint, typecheck, formatting, 87 tests in 23 files, the production build and all 38 development Chrome tests passed. Verified public p-limit and TriageDesk imports, saved two-ZIP comparison, cancellation, cache hits and invalidation, source jumps, deletion highlighting, export contents and mobile width. The initial diff exposed a missing worker and a disposal race. Bundled the worker locally and deferred cleanup while comparison is running. The print check verifies the report frame. Saving a PDF through the system dialog was not automated.

The production Chrome suite also passed with no failed tests in the saved Playwright result. The final console count was unavailable after resuming. Verified 410 local documentation links and Git whitespace checks.

Suggested commit `feat: trace change impact across imported repository snapshots`. Stop before Phase 10.

## Phase 10 · Repository assistant

- Added local retrieval in src/analysis/assistant and assistant.worker.ts, workspace chat and contextual actions, opt-in IndexedDB history, reviewed PaperTrade contexts, authenticated /api/ai and usage handlers, server-side SDK and transactional quotas. Updated environment template, architecture, algorithms, API, storage and operator guidance.
- Passed formatting, lint, typecheck, 91 unit and integration tests, production build and production Chrome E2E. Development Chrome passed 37 of 38 initially. The PaperTrade go-to-line case passed in isolation on retry.
- Mocked Gemini and disposable PGlite covered consent, citations, duplicate requests, quota contention and resets, cache reuse and privacy. No live provider calls, billing verification or multi-connection PostgreSQL load test. Imported repositories remain local. Only the five reviewed sample questions qualify for optional generation.
- Keep generation disabled until [operator checks](GEMINI_SETUP.md) pass. Await separate Phase 11 authorization.

## Phase 11 · Code quality and technical debt

- Updated semantic declarations, model, token windows and worker. Added quality metrics, report worker, imported dashboard, overview, source and graph navigation. Shared report output with the impact view. The q11.0 engine suffix invalidates previous semantic cache entries. No schema or Gemini changes.
- Passed lint, formatting, typecheck, 96 Vitest tests, production build and focused development Chrome quality review. Production Chrome passed 36 tests. The unconfigured-auth case skipped with a configured provider and passed separately in development with auth disabled for that process.
- See [evaluation](ANALYSIS_EVALUATION.md) for fixture results and [rules](ALGORITHMS.md) for candidate limits. Print uses the browser dialog. Physical print output was not checked. The import check used a controlled ZIP with project source. No live external analysis.
- Stop here. [Phase 12 handoff](TEST_INTELLIGENCE_HANDOFF.md) records next inputs only.

## Phase 12 · Test intelligence

- Added semantic/discovery.ts, coverage.ts, recommend.ts, the test-selection worker and regression view. Updated semantic engine/model, graph construction, workspace inspection and impact review. Saved snapshots reuse IndexedDB discovery and impact records. Local coverage is transient. No database schema or Gemini configuration change.
- Passed lint, formatting, typecheck, 102 Vitest tests, production build, focused development Chrome and all 38 production Chrome tests. New recommend unit and browser tests cover rankings, import safety, local persistence, coverage and exports.
- [Evaluation](ANALYSIS_EVALUATION.md) measured 6 relevant pairs from 6 strong selections versus 6 from 11 file-level selections across 14 possibilities. No controlled fault execution. Dynamic registration and aggregate report identity remain limitations. Print dialog output was not manually inspected.
- See [usage and coverage](TEST_INTELLIGENCE.md). Stop before [Phase 13](DOCUMENTATION_ENGINE_HANDOFF.md).

## Phase 13 · Documentation and reports

- Added documents.ts, doc-text.ts, doc-diagrams.ts, documents.worker.ts, publisher.tsx and IndexedDB v8. Integrated imported inspection, impact and regression views. Extended sample publications and reviewed Chat for explicit section enhancement. Updated README, architecture, database, roadmap, [user guide](DOCUMENTATION.md) and [audit](CORE_FEATURE_AUDIT.md).
- Lint, formatting, typecheck, 106 Vitest checks and production build passed. All 39 production Chrome tests passed before a wording-only correction. Rebuilt and reran the production document workflow successfully afterward. The existing development preview had stalled at workspace identity, so verification used the isolated production server.
- tests/unit/publisher.test.ts checks both fixture revisions, missing metadata, model links, redaction, storage isolation, 150 files and 2,000 diagram links. Browser tests inspect actual Markdown, HTML, JSON, SVG and 15 ZIP entries, history, section order, edit protection, Monaco evidence and mocked sample-only AI. Inspected all four pages of the generated A4 PDF. No live Gemini call or printer test.
- Limits include bounded records and diagram groups, structural Markdown, same-file Prisma relationships and best-effort redaction. No Phase 14 work or deployment.

## Phase 14A–14G · Advanced workspace tools

- Added ingestion and analysis revisions, revision worker and job, evolution, semantic incremental planning, boundaries and flow. Wired importer, inspect, review, versions, comparison, reading and flow panels. Added IndexedDB v9 for optional reading progress. See [guide](ADVANCED_TOOLS.md) and [measurement limits](ANALYSIS_EVALUATION.md).
- Lint, typecheck, 111 unit tests, production build and 41 production Chrome scenarios passed. Added revisions unit and browser suites with controlled PR requests, ZIP snapshots, local worker comparisons and downloaded report assertions.
- No live GitHub or Gemini verification. Reading enhancement requires the approved sample. Flow is static. Cold incremental performance remains unmeasured. No deployment or subsequent phase.

## Phase 15 · Audit and verification

- 15A reviewed the Phase 14 handoff material, routes, storage, evidence checks, server and cost controls. Baseline 111 tests passed.
- 15B tightened semantic and graph validation, guarded revision jobs, bounded history and indexed cycle comparisons. Added cache, worker, meter and responsive theme regressions. No dependency, schema or credential changes.
- 15C passed Prisma validation, generation and isolated migration checks, lint, typecheck, formatting, 112 tests, production build and 45 Chrome scenarios including two live public imports. See [release evidence](PRODUCTION_READINESS.md). No hosted approval, deployment or Phase 16 work.

## Phase 16A · Preview preparation

- Reviewed the audit, readiness gates and provider constraints. Updated .env.example, next.config.ts, src/config/app.ts and backend callback tests. Added [setup and rollback](VERCEL_SETUP.md).
- Lint, strict typecheck, 113 tests, Prisma validation, clean install and production build passed. Ten focused production Chrome checks passed in a credential-free copy. See [trace evidence](DEPLOYMENT.md).
- No hosting, migration, secret edits or provider activation. Stop before deployment. A new project uses Production settings on first deployment.

## Workspace usability follow-up

- Added explicit parent links in PageHeader and snapshot-aware demo navigation. Imported tool views can return to the open project without closing it. Dashboard, pull request and unsaved import exits identify their destination. Closing a temporary project through Back to import asks for confirmation.
- Added Back to top for long workspace pages and Clear filters for matching repositories. Source history stays separate from page navigation.
- Lint, typecheck, changed-file formatting, production build and 113 tests passed (two workers after parallel timeouts). Seventeen Chrome scenarios passed, followed by three focused checks on the final build covering mobile links and saved and temporary imports.

## Public site usability review

- Checked 18 public routes on techgiteasy.vercel.app at 320, 390, 768, 1024 and 1440 CSS pixels in a fresh Chrome context. No page-wide overflow measured. Earlier workspace Back links were absent on the live build. The alternative branch URL redirected. No authenticated, write or provider flows were performed on Vercel.
- Connected the workspace selector, breadcrumbs, navigation drawer, sidebar and command palette to the active imported inspection. The homepage now links to Import and explains available analysis. The sandbox links back to How it works. Enlarged mobile controls and added a seven-width regression sweep.
- Local production Chrome suite passed 46 scenarios, including imported desktop and mobile navigation. All 113 unit and integration tests, lint, formatting, typecheck and build passed. The work remains local pending an authorized release.
