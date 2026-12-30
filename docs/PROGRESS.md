# Project status

The [public workspace](https://techgiteasy.vercel.app/workspace) supports guest analysis. Hosted account and AI checks remain separate. See the [roadmap](ROADMAP.md) for open release gates.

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
| 16 | Deployment and production readiness | Guest deployment verified, optional integrations pending |
| 17 | Academic documentation and research evaluation | Pending |

## Verification record

- Release 124eb38 passed 113 unit and integration tests and 46 local production Chrome scenarios. The public guest workflow covered 18 routes, responsive navigation, a synthetic ZIP, editor navigation, local storage and worker execution. The mobile scroll check timed out when started before the settings content loaded. A separate check after layout passed three times.
- [Evaluation data](ANALYSIS_EVALUATION.md) records fixtures, methods and measurements. The [technical audit](TECHNICAL_AUDIT.md) and [release checklist](PRODUCTION_READINESS.md) distinguish local results from external verification.
- Documentation cleanup replaced nine completed handoffs and the historical core audit with current guides and the feature matrix. The README uses public PaperTrade captures, separate from measured repository results. Earlier per-phase logs remain in Git history.

## Code Explorer rendering fix

The public PaperTrade editor had a 5 px Monaco host inside a 540 px grid item at 1440 × 900. The host now fills the panel and the wrapper can shrink on resize. Imported views keep their independent sizing. Regression checks verify that actual source lines intersect the viewport, including after switching modes and reopening the mobile editor. Local production build, lint, types, formatting, 113 Vitest tests and five focused Chrome scenarios passed.

## Repository navigation and overview

Dashboard and Repositories share cards for PaperTrade and imports. Snapshot counts, branch, technologies and cached status come from scoped browser data for imports. The selector and tool prompt list up to six recent imports. Manage repositories opens the full list. Choosing a local project passes the snapshot through memory without adding its identity to a URL. The overview links measured totals to the corresponding tools. Large or partial imports can still require manual analysis.

Production build, lint, type checking, formatting, 113 unit tests and 48 Chrome scenarios passed. A separate read-only public p-limit import exercised impact, graph, API and source navigation, reopening and local cleanup. Its tested snapshot had 11 accepted files, 533 graph nodes and 626 relationships. These counts vary by revision.

## Architecture graph readability

Imported graphs reuse filtered topology, route long forward links through layout waypoints and include return arcs when fitting. The canvas and PaperTrade adjust detail at low zoom. Mobile filters, evidence inspection, duplicate name context and a reversible isolated-node filter improve navigation. Crowded labels can be suppressed and crossings remain possible.

A local Node microbenchmark used 5,000 synthetic files in 50 directories (file index modulo 50) with an import from each file to its successor. After six warmups, 30 alternating comparisons of changing selections had median projection times of 3.71 ms rebuilding and 0.031 ms reusing the projection. Outputs matched. This excludes rendering, worker transport and layout.

Lint, type checking, formatting, production build, 114 unit tests and 48 Chrome scenarios passed. A separate public p-limit import passed. Inspected PaperTrade and a 60-file synthetic ZIP. Rebuilt and reran three graph scenarios after adjusting mobile zoom controls.

## Cold-start repository search

Live graph verification reproduced a search worker termination during script loading at 1,806 ms. Both ZIP and public GitHub searches succeeded when the browser cached the scripts first. The search worker now signals readiness before receiving the local query and files. Startup has a separate 20-second deadline. The 1.8-second execution limit and cancellation on query changes remain in place.

Local production build, lint, types, formatting, 114 unit tests and six focused Chrome scenarios passed. The source navigation test delays a worker download by 2.2 seconds before checking the matching line.

## Network-independent search startup

A fresh Vercel session could exceed even the separate startup deadline while fetching worker scripts. Code Explorer now carries the search code and starts a local Blob worker for each debounced query. The 20-second startup guard now covers a stalled browser. The 1.8-second expression limit remains separate. Browser policy must permit Blob workers.

The production build, lint, types, formatting, 114 unit tests and four focused Chrome scenarios passed. The first searches against a synthetic ZIP and a public p-limit import both succeeded with Chrome offline after loading the editor. The ZIP check also exercised invalid and replaced queries.

## Worker execution budgets on slow connections

Reviewed all 14 worker entry points. ZIP import, semantic analysis and the layout worker shared by architecture and impact previously counted asset downloads against execution limits. Their timers now follow worker readiness. The other workers have no equivalent network startup deadline. See [architecture](ARCHITECTURE.md#worker-startup-and-execution-budgets).

Production build, lint, types, formatting, 118 unit tests and 51 Chrome scenarios passed locally. These included ZIP and public p-limit imports with worker requests held while the browser clock advanced 95 seconds per start. The optional TriageDesk check was excluded.

## Phase 16E · Production experience

The former tour and bundled workspace have been retired. The landing page uses a reproducible, allowlisted [architecture snapshot](ARCHITECTURE.md#production-workspace-and-homepage). Workspace navigation, the catalog, import, inspection and local assistant now use personal repository data. Old IDs lead to selection. Storage and credentials are unchanged.

See the [audit and verification results](PRODUCTION_EXPERIENCE_AUDIT.md). Next release check after authorization is a hosted guest and account smoke test. Live generation remains unavailable.

## Release controls and Settings refinement

[Feature flags](../src/config/app.ts) pause Code Quality, Documentation Generator and Reports. The route registry filters navigation and commands, and Next.js derives build constants from these flags to omit disabled page modules. Legacy repository URLs return to the repository selector. Standalone disabled workspace URLs return to the dashboard. API Explorer is available under Explore and from repository cards. Graph, impact, test and comparison exports remain independent. The generated landing graph now follows the impact review and semantic model imports.

[Settings](../src/features/workspace/settings.tsx) supports eight linkable sections, local search, live previews, section resets, explicit account sync and confirmed storage cleanup. The privacy view reads authenticated usage without requesting generation. No schema changes or data migrations.

Local verification passed lint, typecheck, format, architecture drift, production build and 117 unit and integration checks. Production Chrome passed 43 scenarios. Two gated suites for disabled pages were skipped. Checks included both themes, responsive layouts down to 320 px, direct links, API handler navigation, saved preferences, guest storage and mocked account sessions. Reviewed desktop and phone screenshots. Hosted authentication, live account deletion and deployment were outside this check. Re-enable only after the feature-specific release checks in the [roadmap](ROADMAP.md).

## Architecture Explorer · ARC-1 through ARC-6

[Classification](../src/analysis/graph/architecture.ts), scene projection, the map worker and workspace map now support System, Module and Detailed navigation. Grouping retains graph evidence. The [architecture notes](ARCHITECTURE.md) describe layout, navigation, named views, export and limits. No migration or provider configuration change.

Lint, typecheck, formatting, architecture drift, 119 tests and production build passed. Production Chrome passed 46 scenarios with the two disabled page suites skipped. Checked saved views, deep links, source jumps, filters, export contents, both themes and card bounds at 390, 820, 1366, 1440 and 1920 px. The deep-link test now waits for the new lens before interacting with a repeated selection. A separate public TriageDesk import opened the map for 2,513 graph nodes and 3,215 relationships.

In one local run with in-memory source ZIPs, SnapShare (149 files) showed 7 groups and 16 links with 73 routes folded into API Routes. TechGitEasy (186 files) showed 10 groups and 7 links. First visible card after the Architecture click took 873 ms and 890 ms respectively, excluding import. Both analyses reported partial evidence. The controlled 120-node, 81-link layout took 29 ms vertical and 19 ms horizontal. These are observations on one machine. Role names can be heuristic, and dense routes can share lanes. Next check after approval is hosted visual verification.

## Architecture projection correction

Updated graph classification and scene projection, map state, navigation, cards and edge rendering. System exposes only role groups, even with old expansion IDs. Module budgets whole families. API drill-down shows endpoint source links in the inspector. Back restores the previous view in memory. Existing named views remain available. The [architecture notes](ARCHITECTURE.md) cover evidence and aggregation rules.

Local production Chrome measured 3,613 nodes and 4,572 edges for the 149-file SnapShare source subset. System showed 5 roles and 5 directional links, Module 14 groups and 21 links. All 73 routes rolled up under API Layer. At 1366 × 768 all cards fit at 103% with 15.4 px titles. First card took 857 ms after opening Architecture. Frontend has no verified cross-layer link in this partial graph. TechGitEasy's 186 source files yielded 6 System roles and 4 links. Screen checks included 390, 820, 1366, 1440 and 1920 px. Mobile can require vertical panning.

Lint, typecheck, formatting, architecture drift, production build and 124 tests passed. Chrome passed 46 scenarios, with two disabled tools skipped. Fixtures cover single-role applications, full-stack routing, old expansion state, mixed evidence and 18 imports aggregated to one connection. Next step is review of the local renders before any release.

## Public landing page and footer

The closing section and responsive footer use the shared branding, theme control and enabled view registry. Public tool links open the existing repository picker. Shortcut help opens the workspace dialog. The [social configuration](../src/config/social.ts) exposes confirmed GitHub destinations only. GitHub requires sign-in to file an issue.

Lint, typecheck, formatting, 124 tests and production build passed. Reviewed both themes on desktop and mobile. The first broad Chrome run exposed a single-link assertion in the closing section. Updated the assertion for both buttons. The broad rerun was interrupted, then all 16 landing and workspace Chrome scenarios passed. Next step is review before publication.
