# Architecture decision record

Planning review · 2026-12-23 · [Primary specification](../TechGitEasy_Specification.md)

“Adopt” establishes a design direction. “Conditional” requires a later check. None of these entries asserts an installed version or a passing integration. Record superseding decisions with date, reason, alternatives, consequences and affected tests. Recheck official documentation and actual release manifests at adoption.

## Phase 1 adoption · 2026-12-23

The lockfile was installed with npm 11.11.0 on Node 24.14.1. These are the direct versions used for verification. The [npm registry](https://registry.npmjs.org/) manifests and installed package metadata provided engine, peer and license information in addition to the upstream sources below.

| Area | Installed versions |
|---|---|
| App | Next.js 16.5.3, React and React DOM 19.3.1, TypeScript 6.0.3 |
| UI | Tailwind CSS and @tailwindcss/postcss 4.3.5, PostCSS 8.5.35, shadcn 4.24.1, tw-animate-css 1.5.0, lucide-react 1.96.0, motion 15.0.3, clsx 2.1.1, tailwind-merge 3.7.3 |
| Checks | ESLint 10.17.0, @eslint/js 10.0.1, @next/eslint-plugin-next 16.5.3, eslint-plugin-react-hooks 7.1.1, typescript-eslint 8.77.0, eslint-config-prettier 10.2.0, Prettier 3.10.3 |
| Testing | Vitest 5.1.2, jsdom 26.1.0, @testing-library/react 16.3.3, @testing-library/dom 10.4.2, @playwright/test 1.66.1 |
| Types | @types/node 24.19.5, @types/react 19.3.4, @types/react-dom 19.3.0 |

- **ADR-13 · Adopt.** Strict TypeScript 6.0.3 supplies both the embedded JS compiler API and type checking. Use Next's default Turbopack. The compiler is isolated in the on-demand worker. The production compiler chunk measured about 3.46 MB uncompressed in this build. The first run bears this cost. Measure cold startup again when the parser grows.
- **ADR-14 · Adopt.** Use [Next's plugin directly](https://nextjs.org/docs/app/api-reference/config/eslint) with its recommended and Core Web Vitals rules, typescript-eslint, React Hooks and Prettier. The combined preset pulled React, import and JSX accessibility plugins whose peer ranges excluded ESLint 10. ESLint 9 is deprecated. The direct configuration avoids forcing incompatible peers. Those extra preset plugins are absent. Continue manual accessibility checks.
- **ADR-15 · Adopt.** Use [manual shadcn setup](https://ui.shadcn.com/docs/installation/manual), Tailwind tokens and a local button. No remote fonts or registry requests at runtime. Use jsdom 26.1.0 for component tests because the current jsdom 31 line requires a newer Node 24 patch than this workstation. Chrome supplies the real worker check. Core UI dependencies were brought forward from Phase 2 by explicit Phase 1 instructions.
- **ADR-16 · Adopt.** Disable Next's automatic agent rule and upgrade blocks to preserve project-owned instructions. No experimental runtime feature is enabled. Revisit version-specific options during framework upgrades.

## Phase 2A adoption · 2026-12-23

Verified stable versions from the npm manifests against Next 16.5.3, React 19.3.1 and the local production build. No new external runtime service or credential is involved.

| Package | Role and constraints |
|---|---|
| [geist](https://github.com/vercel/geist-font) 1.10.0 · OFL-1.1 | Self-host Sans and Mono via local font modules. Retain upstream font license and notices when distributing font files. |
| [next-themes](https://github.com/pacocoursey/next-themes) 0.4.6 · MIT | Pre-paint theme setup, local preference and system changes. Limit hydration exception to the root HTML element modified by the provider. Render a stable control tree before mount. |
| [radix-ui](https://www.radix-ui.com/primitives/docs/overview/introduction) 1.9.1 · MIT | Compose shadcn-style controls with keyboard handling, focus restoration and portals. Preserve native semantics for ordinary inputs and disclosure. |
| [cmdk](https://github.com/pacocoursey/cmdk) 1.1.1 · MIT | Local filtering and keyboard selection within the reusable dialog. No remote search. |

- **ADR-17 · Adopt.** Use one semantic token set for a spacious public identity and a denser development surface. Keep typography and brand assets shared. A component preview permits review before landing or workspace work.
- **ADR-18 · Adopt.** The server route calls `notFound()` outside development. Generated brand assets are reusable in all builds. The showcase has no production navigation entry. This local gate supersedes any assumption that a preview must be published.

## Phase 2B adoption · 2026-12-23

- **ADR-19 · Adopt.** Render the public home at `/`. Retain the two-file parser at `/sandbox` with link prefetch disabled. Isolate the four interactive previews behind dynamic imports with local loading boundaries. This keeps the compiler separate and prevents a pending panel from hiding the hero. Keep the development showcase gate from ADR-18. Omit the GitHub action until the origin can be verified publicly. The signed-out check returned HTTP 404.
- **ADR-20 · Adopt.** Ten labelled buttons and two fixed SVG layouts share the same directed [PaperTrade projection](../src/components/landing/sample.ts). A list exposes equivalent links. Fixed coordinates avoid a runtime layout dependency for this small, stable example. Changes to the example require checking both path tables, line references and label widths. The later graph-library decision remains open.
- **ADR-21 · Adopt.** [Reverse breadth-first traversal](../src/components/landing/traversal.ts) records a shortest evidence path per consumer. Mark each vertex on discovery to handle repeated edges and cycles. Time and storage are O(V + E). Count tests as a subset of resolved consumers. Handle the one inferred fetch separately after the resolved pass. This matches the [fixture](REFERENCE_FIXTURE.md) without implementing a resolver, test ranking or coverage. The rounding edit isolates one proposed change. The example conversation opens inert, local source excerpts and requires no model or credentials.

## Phase 2C adoption · 2026-12-23

- **ADR-22 · Adopt.** Keep the guest shell in a nested App Router layout. A central route registry drives both the sidebar and command palette. Separate page components share a flexible main region. This avoids copying route lists into each page. Browser checks retain a reference to the shell across navigation.
- **ADR-23 · Adopt.** Resolve the public demo from the URL. A second stored selection could disagree with browser history. Global pages clear context, unavailable IDs offer recovery and repository commands prompt for a sample when necessary. Only the reviewed sample slug can open demo content. Private source and repository names remain outside URLs.
- **ADR-24 · Adopt.** Reuse the local Radix and cmdk controls and the existing theme provider. Store only `expanded` or `collapsed` in `techgiteasy-sidebar`, with a memory fallback if browser storage is unavailable. Responsive defaults apply until a preference is chosen. The mobile drawer never writes a desktop width. Guest Mode has no identity backend, import processing or external requests. No package was added.

## Phase 2D–2H adoption · 2026-12-23

- **ADR-25 · Adopt.** Use two reviewed sample snapshots as the frontend adapter. The frozen fixture takes precedence over suggested extra trading routes and files. Direct evidence, inferred edges and unresolved expressions remain separate. Loaders accept only the public sample key. Import validation reads strings, file names and sizes only.
- **ADR-26 · Adopt.** [React Flow](https://github.com/xyflow/xyflow) `@xyflow/react` 12.12.1 and [Dagre](https://github.com/dagrejs/dagre) `@dagrejs/dagre` 3.1.5 provide the canvas and automatic layout. Both packages declare MIT. The pinned React Flow peer range includes React and React DOM 19. Keep attribution visible. Dagre runs on the small sample only. Reconsider a layout worker and grouping for large graphs.
- **ADR-27 · Adopt.** [Monaco Editor](https://github.com/microsoft/monaco-editor) 0.58.0, MIT, uses the local ESM editor entry with a small token grammar, no CDN or language service. Upstream does not support mobile browsers. Offer a mobile line viewer and desktop text mode. Dispose editor and model on replacement. The production build and browser tests exercise the installed entry with Next and strict TypeScript.
- **ADR-28 · Adopt.** All three packages run locally without accounts, usage quotas or paid services. Checked official npm version, license and peer metadata and installed package manifests. Preserve their LICENSE files and Monaco ThirdPartyNotices.txt in redistributions. The lockfile pins transitive packages. No remote assistant requests, sample execution or new persistent repository data.

## Decisions

| ID and state | Decision and rationale | Alternative considered | Cost, risk and check |
|---|---|---|---|
| ADR-01 · Adopt | Next.js App Router gives the public site, interactive client and optional Node handlers one release unit. | Vite SPA plus a separate API | Client/server boundaries and worker bundling require discipline. Build and load a worker in Phase 1. |
| ADR-02 · Adopt | Analyze in the browser so private source remains local and large parsing jobs consume device resources. | Server queue, Express or Python analyzer | Hardware varies. Enforce bounded imports, release trees and offer syntax-only mode. |
| ADR-03 · Adopt | Web Workers isolate parsing and layout from input and rendering. | Main-thread batching alone | Cloning objects costs memory. Pass handles and compact pages. Terminate unresponsive jobs and rebuild safely. [Worker lifecycle](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers) |
| ADR-04 · Adopt | IndexedDB supports structured local snapshots and indexed queries after explicit save. | localStorage or mandatory cloud history | Origin storage may be evicted or shared in a profile. Default to memory, show reimport guidance and test deletion. [Storage limits](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria) |
| ADR-05 · Conditional | PostgreSQL via Neon and Prisma offers relational ownership, unique keys and transactional reservations across function instances. | In-memory counters, Redis or hosting a graph database | Cloud adds setup and cold starts. Keep authorization and quotas server-side, pool connections and test concurrent final-slot reservations. [Transactions](https://www.prisma.io/docs/orm/prisma-client/queries/transactions) |
| ADR-06 · Adopt | Directed adjacency lists preserve source evidence. Incoming BFS answers impact queries, Tarjan finds cycles, topological sorting orders condensed groups. | Name search, dense matrices or a hosted graph engine | Incomplete resolution limits recall. Expose inference and missing edges. Compare file-only and symbol paths on hand labels. [Methods](ALGORITHMS.md) |
| ADR-07 · Conditional | Gemini is a configurable text explanation candidate with model-specific free access. Local retrieval restricts context and cost. | Paid APIs, always-loaded browser model or vector service | Terms, project limits and data use may rule out live operation. Keep it disabled until the [eligibility checks](DEPLOYMENT.md) pass. |
| ADR-08 · Adopt | AI is optional. Structural facts, test selection and reports must be reproducible from graph evidence. | Model-generated graph and mandatory chat | Deterministic explanations require extra design. Validate a complete no-key demonstration and reject fabricated references. |
| ADR-09 · Conditional | Vercel Hobby fits a personal academic Next.js deployment without an always-on laptop. | Dedicated VM or static-only host | Check terms, transfer and runtime limits. Keep the credential-free version releasable and avoid source uploads. |
| ADR-10 · Adopt | Start with JS, JSX, TS and TSX. One compiler family supports common language syntax, symbols and aliases. | Regex extraction or multiple independent parsers | Missing types and dynamic dispatch remain uncertain. Test a bounded virtual host and document unsupported constructs before expanding languages. |
| ADR-11 · Conditional | Use only read-only GitHub public REST calls for source. Sign-in is a separate identity path. | Server archive proxy or personal tokens in the browser | Requests can run out before all blobs arrive. Estimate cost, pin revisions and route users to ZIP when incomplete. |
| ADR-12 · Adopt | Use opt-in data sharing with public sample IDs for AI and minimal approved summaries. | Accept uploaded excerpts claimed public by the client | A curated manifest takes maintenance. Bind excerpt IDs to immutable versions and test tampering, revocation and stale consent. |

## Compatibility and licensing ledger

Planning sources point to official documentation or upstream repositories. The listed library licenses permit evaluation without a mandatory service subscription. Preserve applicable copyrights, license text, notices and source availability obligations. Review the actual distributed package, embedded code, icons and transitive licenses before use. Do not assume publication permission for third-party repositories. No project-wide distribution license has been selected for TechGitEasy.

| When | Recommendation and upstream license evidence | Compatibility check or fallback |
|---|---|---|
| 1 | [Node 24.x LTS](https://nodejs.org/en/about/previous-releases) with [upstream licenses and notices](https://github.com/nodejs/node/blob/main/LICENSE), [npm CLI](https://github.com/npm/cli/blob/latest/LICENSE) under Artistic-2.0, [Next.js](https://github.com/vercel/next.js) and [React](https://github.com/react/react) under MIT | [Next installation](https://nextjs.org/docs/app/getting-started/installation) lists Windows and Node ≥20.9. [Vercel runtimes](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions) include 24.x. Pin the same major for development, builds and functions. Resolve the release's React peer range. |
| 1, 5 | Strict [TypeScript](https://github.com/microsoft/TypeScript), Apache-2.0. Target a supported stable 6.x JS compiler API in the worker. | [Microsoft's 7.0 release](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/) lacks that API. Keep worker compiler behind an adapter. Use the documented 6.x compatibility package if tooling needs a newer compiler. Verify actual browser bundling and semantic linking. [API](https://github.com/microsoft/TypeScript/wiki/Using-the-Compiler-API) · [baseUrl deprecation](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-6-0.html) |
| 1–2 | [ESLint](https://github.com/eslint/eslint), [Vitest](https://github.com/vitest-dev/vitest) and [React Testing Library](https://github.com/testing-library/react-testing-library), MIT. [Playwright](https://github.com/microsoft/playwright), Apache-2.0. | Choose compatible lint plugins and test peers. [Vitest guide](https://vitest.dev/guide/) lists Vite ≥6.4 and Node ≥22.12. Use a separate browser build smoke check. [Playwright](https://playwright.dev/docs/intro) lists Windows 11. |
| 2 | [Tailwind](https://github.com/tailwindlabs/tailwindcss), [shadcn/ui](https://github.com/shadcn-ui/ui) and optional [Motion](https://github.com/motiondivision/motion), MIT. [Lucide React](https://github.com/lucide-icons/lucide/blob/main/LICENSE), ISC with MIT terms for inherited icons. | Check [browser support](https://tailwindcss.com/docs/compatibility), [Next integration](https://ui.shadcn.com/docs/installation/next), copied component dependencies and [Motion peers](https://motion.dev/docs/react-installation). Start with CSS transitions. |
| 3 | [Prisma ORM](https://github.com/prisma/prisma), Apache-2.0. [Auth.js](https://github.com/nextauthjs/next-auth), ISC, preferred subject to stable adapter review. | [Prisma requirements](https://www.prisma.io/docs/orm/reference/system-requirements) include Node 24 and Windows. [Auth.js installation](https://authjs.dev/getting-started/installation) shows a beta tag. Do not install a beta by default. Verify a maintained stable Next.js/Prisma/GitHub combination. If unavailable, evaluate a stable alternative such as Better Auth with its own license, privacy and migration review. Keep local mode independent. |
| 4 | [zip.js](https://github.com/gildas-lormeau/zip.js), BSD-3-Clause, candidate for Web Streams. Use browser fetch for GitHub. | Confirm bounded streaming, entry metadata, path checks, abort and no unnecessary nested workers. Reject inputs the reader cannot inspect safely. Defer Octokit unless direct fetch proves insufficient. |
| 7 | [React Flow](https://github.com/xyflow/xyflow), MIT. Keep attribution. [ELK.js manifest](https://github.com/kieler/elkjs/blob/master/package.json) lists EPL-2.0 OR GPL-3.0-or-later. | Use [React Flow](https://reactflow.dev/learn) in a client component. Review [EPL terms](https://github.com/kieler/elkjs/blob/master/LICENSE.md) and bundled notices before distributing ELK, provide corresponding source access as required and test [worker asset loading](https://github.com/kieler/elkjs). Fall back to grouped topological layers and a list if necessary. |
| 8 | [Monaco Editor](https://github.com/microsoft/monaco-editor), MIT | Load worker assets from the same origin. Upstream does not support mobile browsers. Provide a read-only line viewer and disable redundant language services when using the analysis index. |
| 10 | Gemini server REST interface, conditional under [provider terms](https://ai.google.dev/gemini-api/terms) | No browser key, mandatory SDK, embeddings or paid grounding. Verify quotas and eligibility in the actual project before use. |

### Outstanding decisions

1. Phase 1 resolved local bundler and version compatibility above. Hosted worker asset checks remain deferred.
2. Phase 3 must validate auth adapter maintenance, database driver transactions, token retention, privacy text and region. A beta-only path does not satisfy the stable-release constraint.
3. Phase 4 must benchmark archive/time limits and choose a reader after negative tests. Phases 5–6 must record which framework patterns are supported.
4. Phase 10 must establish whether any deployment audience is eligible and which unbilled model, if any, has a verifiable quota and safe local token bound. Keep the unrestricted demo AI-free.
5. Before public release choose a project license, confirm source and sample rights, decide measured performance targets after a pilot and document provider limits again.
