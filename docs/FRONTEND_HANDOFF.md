# Frontend handoff · PaperTrade Guest Mode

## Phase 4 integration

[Import](../src/features/workspace/importer.tsx) now owns transient input and selection. [Intake](../src/features/workspace/intake.tsx) previews branches, reports worker progress, confirms saves and cancels obsolete operations. [Catalog](../src/features/workspace/catalog.tsx) merges imported, sample and GitHub metadata rows. [Inspector](../src/features/workspace/inspect.tsx) shows real diagnostics, package evidence, virtual folders, tabs, literal search, copy controls and read-only Monaco. Selection is in memory. Use Repositories to reopen after refresh. The built-in fixture and its evidence tools remain distinct. Review the [manual workflow](REPOSITORY_INGESTION.md).

## Phase 3 integration

[Sign in](http://localhost:3000/login) uses the same brand, typography and theme. Header, sidebar and profile menu read the shared account provider. The workspace stays public. Repositories now supports a bundled sample, a scoped copy with file inspection and an optional cloud record. Search and sort run in the browser. Settings displays the profile, explicit preference synchronization, storage estimates and scoped erasure. Reports offers an explicit local save after generation. The built-in sample cannot be renamed or deleted. Guest and account records are separate. The [backend handoff](BACKEND_HANDOFF.md) supersedes Phase 2 storage and authentication assumptions below.

## Walkthrough

Run `npm ci` and `npm run dev` with Node 24. No environment file is needed. Open [the workspace](http://localhost:3000/workspace), select PaperTrade, then open Architecture. In List view pick calculatePortfolioValue, open the source, analyze impact and review the proposed tests. Export the checklist or follow the test report link and download JSON. Use the comparison to inspect why the old fee test belongs to A alone.

The browser displays **synthetic source and reviewed relationships**. The dashboard counts the bundled project separately from personal imports. Neither the sample's tests nor its imports, JSX or database expressions execute. The [reference key](REFERENCE_FIXTURE.md) is independent of any future analyzer.

## Routes and components

The public home `/` retains its interactive graph and guided examples. `/sandbox` still runs the separate two-file browser worker on request. `/design-system` is a development-only showcase. The persistent [workspace layout](../src/app/workspace/layout.tsx) has its own loading, missing and retry boundaries. The following modules live in [the workspace feature](../src/features/workspace).

| Route under `/workspace` | Implementation and actions |
|---|---|
| Root | `pages.tsx` and `common.tsx` render Dashboard, repository art, overview counts, activity, quick actions, demo and import links. |
| `repositories` | Repositories, search, type filter, name or size order, grid/list, context menu and details. The single available item limits visible sort differences. |
| `import` | `importer.tsx` and `validation.ts` check canonical GitHub URLs, separate refs and ZIP name/size. Planned stages are static. Only the sample opens. |
| `settings` | `settings.tsx` controls theme, sidebar, density, motion, editor and graph defaults, reset, session history, privacy and version information. |

All subsequent paths start with `/workspace/papertrade/`. The [dynamic route](../src/app/workspace/[repositoryId]/[view]/page.tsx) validates both segments. Unknown IDs receive recovery, unknown views a missing-page state. `repository-page.tsx` selects tools lazily from a typed registry. The public keys `v`, `id`, `line`, `compare` and `report` describe reviewed examples only. Example [S7 in snapshot A](http://localhost:3000/workspace/papertrade/code?v=A&id=summary&line=7). Invalid entity and line selections offer a return link.

| View | Component and working behavior |
|---|---|
| `overview` | Overview in `overview.tsx` counts snapshot A files, nonblank lines, declarations, tests, imports, cycles and endpoints. Folder links open a representative file. A request path leads into the graph. |
| `architecture` | Architecture and GraphCard in `architecture.tsx` and `canvas.tsx` provide five projections, filters, search, focus, expand, list, pan/zoom, dragging, minimap, fit, fullscreen workspace, source inspector and visible graph JSON. |
| `code` | Code, Tree, Splitter and Monaco in `code.tsx` and `monaco.tsx` provide read-only tabs, text and filename matches, line navigation, symbol and evidence links, copy, plain text and adjustable panels. Press Enter after entering a line. |
| `dependencies` | Dependencies in `dependencies.tsx` traces incoming or outgoing paths from a module or symbol. Select an endpoint to read each supporting site. Cycles and unresolved sites appear separately. |
| `assistant` | Assistant in `assistant.tsx` matches six fixed questions against A. Page-local conversations show the newest answer first. A small text renderer handles bold terms, code and reviewed citation keys. Unsupported input offers questions. No model connection. |
| `impact` | Impact, Findings and Comparison in `impact.tsx` provide bounded reverse traversal, graph and equivalent rows, inferred links, direct source jumps, side-by-side file changes and Markdown export. Recommendations use all depths. |
| `tests` | Tests in `tests.tsx` filters priorities, explains static paths, distinguishes historical and head rankings and exports a checklist. Coverage is unavailable. |
| `quality` | Quality in `quality.tsx` shows size, branch, cycle, coupling and duplicate summaries with severity, explanation, evidence and suggested review. |
| `api` | Api in `api.tsx` filters the one registered GET route and links to the controller, guard, service, ORM access and inferred model. Request and response examples are illustrations. |
| `documentation` | Documentation in `publications.tsx` generates six structural document types with a local heading preview, section navigation for longer documents, Markdown source, clipboard, download and print. |
| `reports` | Reports uses the same Publication component for overview, dependency, impact, test and quality exports. Preview is immediate. Generate prepares the selected result and records it in memory. Markdown and JSON carry the snapshot and limitations. Print uses the browser PDF dialog. |

## Shared contracts and state

- [Sample model](../src/analysis/sample/repository.ts) exposes Repository → Snapshot → SourceFile, Entity, Relation and diagnostics. The snapshot owns identity. A reviewed key such as `summary` only has meaning with its revision. Files use `f-` keys. Entities refer to their file and inclusive one-based lines. Edges store a consumer, dependency, relation, source line, evidence flag and reason. [Projection](../src/analysis/sample/projection.ts) keeps the small landing subset independent of workspace libraries.
- [Paths](../src/analysis/sample/paths.ts) builds adjacency per query, marks on enqueue, prefers resolved paths and adds only new inferred results. Imports and symbols are separate graphs. Time is O(V + E) per pass plus materializing paths. Repeated reachability for small sample cycles is deliberately bounded by this fixture. Production needs worker-based adjacency, predecessor maps and SCCs.
- [Changes](../src/analysis/sample/change.ts) compares stable reviewed keys and actual text on both sides. It preserves the old graph for deletions. Test files are ranked by changed test/direct call, indirect resolved call, import-only/inferred evidence, then unknown. Ties use shortest distance and path. No evidence of safety follows from the last group. [Quality](../src/analysis/sample/quality.ts) and [documents](../src/analysis/sample/documents.ts) consume the same snapshots.
- `routes.ts` drives navigation, static pages and commands. `shell.tsx`, `navigation.tsx`, `controls.tsx` and `states.tsx` own desktop and mobile navigation, guest actions, chooser, keyboard guide, help and recovery. `links.ts` builds public sample URLs. `tools.tsx` shares citations, evidence rows, test links, diagnostics and downloads. Object URLs are revoked after use.
- `session.tsx` retains the last six sample visits and eight report actions in layout memory. Reloading starts a new session. Editor tabs, graph layout overrides, filters, import fields and chat are page-local. Theme and sidebar use existing preference keys. `options.ts` validates `techgiteasy-tools` and falls back to memory. No project, question, source, ZIP, answer or API key is written to local storage. Clearing demo preferences also clears in-memory activity. Resetting workspace defaults preserves that activity.
- Layout and selection are separate. React Flow and Dagre load with graph tools. `layout.ts` groups weakly connected components before arranging each group and packing rows. This keeps disconnected files from forcing a wide single row. Monaco loads only for the desktop code surface using bundled editor and tokenizer modules. A mobile line viewer replaces it through 760 px. No external editor services or packages loaded from the sample. The graph list remains useful when a fitted diagram is too small.

## Replacing the sample

1. Keep the [worker protocol](API.md) behind a validated adapter. Convert a ready analysis result into a bounded Snapshot view with opaque keys, qualified scope, immutable revision, spans, diagnostics and evidence provenance. Validate references before rendering. The current adapter trusts only bundled records.
2. Replace fixture-specific routes, question matches, known entry points, graph projections and static API examples with capability-driven data selectors. Replace URL-based sample keys with opaque session handles. Never serialize private paths, contents, queries or user repository names to history or server props.
3. Replace reviewed key matching with content hashes and explicit cross-version match evidence. Implement cancellation, limits, partial results, stale-message rejection and the full manifest lifecycle before enabling import. Replace sample scans with worker-backed search and real AST/coverage rules. The small text tokenizer and metric rules apply only to the controlled fixture.
4. Connect local import and analysis independently of cloud accounts. Revalidate and sanitize all future Markdown, file labels, exports and deep links for untrusted data. Structural documentation remains available without AI.

## Historical Phase 2 handoff and limits

Review [database ownership](DATABASE.md), [architecture](ARCHITECTURE.md), [decisions](DECISIONS.md) and [verification](TESTING.md). The original handoff requested separate authorization. Start with a memory implementation and explicit IndexedDB save/forget controls, staged writes and recovery. Verify stable auth adapter, driver and transaction compatibility, free allowances, privacy and deletion behavior before optional GitHub OAuth, Prisma and Neon summaries. Verify signed-out operation and ownership isolation with two accounts. Distinguish cloud deletion from local erasure. Never persist private code by default.

Phase 2 alone added no server endpoints, login, database, repository ingestion, production parser, live AI, test execution or deployment. The public sample is small and synthetic. Switches, filters and graph positions do not establish production scalability. Review physical devices, screen readers, other browser engines, production worker assets and hosting separately. See [progress](PROGRESS.md) for local verification.
