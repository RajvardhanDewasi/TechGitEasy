# Project progress

**Current checkpoint · Phase 2C completed, 2026-12-23.** Phase 2 remains open. Phase 2D awaits explicit instruction. The public home, guest workspace and worker sandbox are operational locally. No external integrations or deployment are configured.

## Phase register

| Phase | Outcome | Status |
|---|---|---|
| 0 | Planning and architecture | Complete |
| 1 | Project initialization and technical foundation | Complete |
| 2 | UI/UX and design system | In progress · 2A, 2B and 2C complete |
| 3 | Local storage, authentication and database | Pending |
| 4 | Repository ingestion | Pending |
| 5 | AST parsing and semantic analysis | Pending |
| 6 | Dependency and knowledge graph | Pending |
| 7 | Interactive architecture visualization | Pending |
| 8 | Source code explorer | Pending |
| 9 | Change impact analysis | Pending |
| 10 | AI-powered repository intelligence | Pending |
| 11 | Code quality and technical debt | Pending |
| 12 | Intelligent test recommendations | Pending |
| 13 | Automated documentation and reporting | Pending |
| 14 | Optional advanced integrations | Pending optional review |
| 15 | Testing and performance optimization | Pending |
| 16 | Deployment and production readiness | Pending |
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
- [ ] **Phase 2D** — Repository dashboard and import interface
- [ ] **Phase 2E** — Architecture graph and code explorer interface
- [ ] **Phase 2F** — AI assistant and impact analysis interface
- [ ] **Phase 2G** — Remaining application pages and settings
- [ ] **Phase 2H** — Responsive refinement, accessibility and interaction polish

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

**Next action.** Wait for explicit authorization for Phase 2D, the repository dashboard and import interface.

Suggested commit — `feat(workspace): add guest navigation, repository context and command palette`
