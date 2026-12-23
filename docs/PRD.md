# Product requirements · TechGitEasy

**Phase 0 design** · [Source brief](../TechGitEasy_Specification.md) · [Delivery gates](ROADMAP.md)

## Executive summary

A solo developer should be able to explain an unfamiliar JavaScript or TypeScript repository, trace a proposed edit back to consumers and choose regression tests with evidence. Today these steps require reconciling text search, code navigation, diagrams and coverage by hand. Matching names alone confuses aliases and unrelated functions. File-only searches can overstate the reach of a small edit. A conversational answer can hide unsupported assumptions.

Build a browser workspace around a source-backed dependency graph. Show which evidence comes from syntax, which connections are inferred and which test observations came from a known run. Let the visitor inspect any supporting line and export findings without an account or model. Study whether the richer evidence improves test prioritization at equal execution cost.

## People and decisions

| Persona | User story | What resolves the question |
|---|---|---|
| Student or new contributor | As a newcomer I want to trace a screen to its API so I can explain the architecture. | Keyboard path from a fetch to a handler, with inference label and lines |
| Developer | Before editing a shared calculation I want to know which callers to inspect. | Direct and indirect paths, unrelated siblings excluded |
| Reviewer or technical lead | Reviewing a deletion, I want to recover the previous callers and choose tests. | Base evidence survives deletion, runnable head tests separated |
| Architect or maintainer | I want to locate cycles and coupling before refactoring. | Reproducible metrics with definitions, scope and exclusions |
| Privacy-conscious contributor | I need to inspect local code without sharing it. | Local-only session, explicit save and independent deletion controls |

## Scope and priority

**P0, engineering MVP through Phase 9.** One repository per workspace, two versions for comparison, JS/JSX/TS/TSX, ES modules, common React components, straightforward Node/Express handlers and narrowly tested Next.js conventions. Include the bundled sample and ZIP route, with best-effort public GitHub access. Local functionality takes priority if a provider is unavailable. Establish optional identity and storage boundaries in Phase 3.

**P1, main capstone through Phase 13.** Restricted public example assistant, quality analysis, Jest and Vitest recommendations, optional coverage and deterministic documentation. Validate assistant behavior with controlled substitutes when live use is ineligible. Keep the limitation visible.

**P2, Phase 14 review.** Consider incremental updates, read-only PR analysis, history, architecture rules, a VS Code adapter, Python or Java adapters, imported trusted traces and membership-based collaboration individually. Defer cross-repository graphs, arbitrary execution, merges and automatic posting. Phases 15–17 remain necessary for validation, release and academic reporting.

## Functional requirements and acceptance

Each row is a future acceptance test. Evidence is defined in [testing](TESTING.md) and the [PaperTrade scenario](REFERENCE_FIXTURE.md).

| ID | Priority / phase | Requirement | Acceptance example |
|---|---|---|---|
| F01 | P0 / 1–2 | Provide a public entry, distinct workspace and clearly labeled sample. | A signed-out keyboard user reaches the example with no environment configuration. |
| F02 | P0 / 3 | Offer local opt-in storage, optional login, approved metadata sync and separate deletion. | Closing an unsaved workspace loses source. Account B cannot read or delete A's summary. Cloud deletion leaves a saved local copy intact. |
| F03 | P0 / 4 | Validate ZIP or public owner/repository and branch or commit. Show detected languages, framework hints, dependency manifests, file tree and skipped reasons. | Pin a SHA before fetching blobs. Reject a truncated tree as incomplete and offer ZIP. No dependency installation. |
| F04 | P0 / 4–5 | Track stages, cancellation, reanalysis and immutable snapshot identity. | After cancel, a late result cannot replace the active view. Identical accepted contents produce the same manifest digest. |
| F05 | P0 / 5 | Extract declarations, variables, functions, methods, classes, exports, aliases, JSX, calls, route candidates and spans. | Two same-named functions stay distinct, renamed bindings reach P2–5, missing targets remain diagnostic. |
| F06 | P0 / 6 | Construct directed, evidence-classified relationships with both adjacency directions. | Both PaperTrade cycles and all three resolution diagnostics per version match the manual labels. |
| F07 | P0 / 7 | Group, search, filter, focus, expand and inspect graph paths via canvas and equivalent list. | Toggle incoming/outgoing, zoom, pan, use minimap and preserve selection while collapsing a group. |
| F08 | P0 / 8 | Provide read-only tree, tabs, breadcrumbs, global search, definition and references. | Follow S7 to P2–5 and return to the exact call. Retain snapshot and position. |
| F09 | P0 / 9 | Analyze a hypothetical symbol or file and compare two revisions. | Distinguish added, deleted, modified, comment-only, ambiguous and module changes. Show paths by version, inferred UI and partial results. |
| F10 | P1 / 10 | Combine local search, graph retrieval, cited explanations and scoped history. | Show reviewed sample excerpts before explicit submission. Reject an unknown citation. Rate limits yield local results. Local ZIP never offers remote submission. |
| F11 | P1 / 11 | Report complexity, size, coupling, cycles, unused exports and duplicate candidates with review suggestions. | Show the formula, threshold, source and known blind spots. P's calculation scores 2 under the specified rule. |
| F12 | P1 / 12 | Map tests, rank with reasons, compare coverage history and export a checklist. | A coverage places T first. Stale coverage gets no promotion in B. Historical O is excluded from runnable B tests. |
| F13 | P1 / 13 | Export architecture, API, module, function, onboarding and impact documents with diagram and print views. | Offline generation after assets load identifies revisions, mode, evidence and omissions. Export handles hostile labels safely. |
| F14 | P0–P1 / 2–13 | Provide accessible settings, privacy notices and feature availability feedback. | User can identify active data destinations, reset local data and distinguish absent setup from zero findings. |

## Workflows

1. **Try the sample.** Open landing → choose PaperTrade → inspect overview → search for `calculatePortfolioValue` → follow an incoming path → inspect S7 → return with selection intact. The example is labeled even when exported.
2. **Analyze privately.** Choose ZIP → review limits → scan with cancel available → review exclusions and analysis mode → explore. Explicitly save locally or close. A rejected archive leaves the previous snapshot unchanged.
3. **Import publicly.** Enter canonical GitHub URL and ref separately → resolve public visibility and immutable revision → preflight remaining requests → load supported files or offer ZIP → inspect diagnostics. Optional sign-in for summaries does not authorize access to private GitHub code.
4. **Review a change.** Select a function or two matching-project versions → inspect modified, old-only and new-only paths → examine uncertainty → import optional per-test ranges → prioritize and export. Run tests separately in a trusted environment.
5. **Ask a question.** Local search returns symbols and evidence first. An eligible, signed-in sample user may preview excerpts, cost allowance and data-use notice, then confirm once. Follow local links back from the answer. On refusal, timeout or invalid evidence keep search available.
6. **Reopen or erase.** Restore a compatible saved snapshot or show reimport instructions for a summary. Confirm each data deletion independently. Show precisely what remains.

## Non-functional requirements

| Area | Proposed boundary | How to verify |
|---|---|---|
| Capacity | 25 MB compressed ZIP, 50 MB expanded including ignored entries, 500 source files, 500 KB per source file. Decimal units. | Boundary and one-over tests, actual streamed byte counts. Proposed additional limits of 5,000 entries and 30 seconds extraction, subject to profiling. |
| Responsiveness | One active analysis job per browser workspace. Heavy work in workers. Initially at most 300 visible graph nodes. | Check cancellation, stale results, input responsiveness, lazy chunks and that grouping preserves full reachability. |
| Privacy | Zero outbound repository data for local/private work. Unsaved state in memory. No credentials or sensitive logging. | Inspect network, logs, storage, exports and URL history with unique sentinel strings. |
| Safety | Imported artifacts are data only. No scripts, packages, arbitrary URLs, plugins or model tools. | Negative import, rendering, ownership and prompt-context cases. |
| Reliability | Distinct unsupported, incomplete, syntax-only, empty and failed states. | Simulate missing type packages, quota, storage eviction and worker failure. Preserve prior ready state or explain reimport. |
| Accessibility | Target WCAG 2.2 AA and responsive keyboard access. | Manual assistive technology, zoom, contrast and motion checks per [design system](DESIGN_SYSTEM.md). |
| Portability and cost | Windows 11, npm, modern browsers, Vercel Hobby within free allowances. | No-secret build and authorized second-device smoke test. Verify actual resource consumption before release. |
| AI | No automatic calls. Maximum one generation per explicit submission. | Verify [quota and fallback contract](API.md), including a disabled provider. |

## Success measures

Required gates include exact agreement on the frozen supported fixture, every displayed relationship traceable to evidence or an explicit limitation, zero unauthorized source transfers, zero automatic generations and a credential-free end-to-end walkthrough. These are **targets**. No measurements exist.

Record extraction precision and recall, impact misses and false alarms, faults retained at fixed runtime, time to first failure, answer support, cold and warm graph time, memory where observable and cancellation delay. Establish practical device thresholds after a pilot and before the main comparison. Publish negative and inconclusive outcomes. A useful result can include finding where symbol analysis misses dynamic links.
