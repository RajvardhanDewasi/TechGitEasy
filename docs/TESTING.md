# Verification and research protocol

## Phase 1 · verified local checks

After `npm ci` use `npm run lint`, `npm run typecheck`, `npm run format:check`, `npm run test` and `npm run build`. Vitest runs unit and jsdom integration tests once. Use `npm run test:watch` during editing. Prettier leaves the original Markdown and generated outputs alone.

For Playwright install its Chromium browser once with `npx playwright install chromium`, or use an existing Chrome installation through the channel setting below. The latter was used on Windows. The test runner starts and stops Next on loopback ports 3210 (development) and 3211 (production). Keep those ports available and stop other Next development servers in this checkout.

```powershell
$env:PLAYWRIGHT_CHANNEL = "chrome"
$env:E2E_PRODUCTION = "0"
npm run test:e2e
npm run build
$env:E2E_PRODUCTION = "1"
npm run test:e2e
Remove-Item Env:E2E_PRODUCTION, Env:PLAYWRIGHT_CHANNEL
```

On 2026-12-23 all 13 Vitest checks passed across four files. They cover configuration, conditional classes, altered syntax and line numbers, aliases, malformed or unsupported input, message validation, error privacy, rendering, failed startup, cancellation and stale replies. Chrome passed two Playwright cases in each mode. The checks watch for browser errors and hydration warnings on the demo, verify no worker before the click, observe a new worker per run, inspect returned source sites, switch themes, check a 390 px viewport and verify the 404. The observed page made no off-origin requests during the demo test.

Cancellation timing is simulated in the component suite. This run does not establish large-input performance, full accessibility, cross-browser support or deployment behavior. Screenshots under `test-results/` are local artifacts.

## Phase 2 workspace checks

To reuse a running local development preview on 127.0.0.1 port 3000, set `$env:E2E_PREVIEW = "1"` before the development browser command. The default remains an isolated server. Production always uses 3211 after a build. Run the two suites in sequence because they share the test output directory.

- [Fixture tests](../tests/unit/sample.test.ts) check source sites, cycle and expected reachability. [Layout tests](../tests/unit/layout.test.ts) check both orientations for node collisions in each revision. [Change tests](../tests/unit/change.test.ts) separate file paths, symbols, deletions and priority. [Document checks](../tests/unit/documents.test.ts) inspect both versions and the guard score.
- [Validation tests](../tests/unit/import.test.ts) include canonical URLs, traversal, encoded separators and decimal ZIP bounds. [Integration cases](../tests/integration/frontend.test.tsx) check the validation announcement, clear action and inference citation.
- [Browser workflows](../tests/e2e/frontend.spec.ts) visit all 15 workspace pages at 375, 390, 768, 1024, 1280, 1440 and 1920 px. Screenshots in `playwright-report/ui-*.png` include desktop, light and phone variants. The report print test hides navigation and writes `demo-print.pdf`. Browser checks include the graph list, touch tree, Monaco, path depth, sample responses, keyboard report export, downloaded content, preferences and an invalid source key. Existing tests retain landing and worker coverage.
- Results and exclusions are in [progress](PROGRESS.md). These tests do not evaluate production parsing, coverage collection or remote ownership.

## Future evaluation

**Planned tests, no full repository measurements.** The first expected results are [manual labels](REFERENCE_FIXTURE.md). Maintain the answer key independently of analyzer output. Phase 0 verifies documents only. Record actual outcomes in [progress](PROGRESS.md).

## Test layers

| Layer | Planned tooling and scope | Required failures to exercise |
|---|---|---|
| Unit | Vitest for normalization, compiler host, span lookup, graph operations, scoring, budgets and formatting | Path collisions, missing bindings, empty structures, cycles, invalid ranges and deterministic ties |
| Component | React Testing Library with role-based queries for trees, command palette, reports, confirmation and live status | Lost focus, unavailable features, small viewports, hidden evidence, expired allowance |
| Integration | Real worker against inert text fixtures, IndexedDB in browser, route contracts with provider doubles, isolated PostgreSQL when authorized | Stale job events, partial staging, rollback, corrupt cache, account isolation, concurrent quotas |
| End-to-end | Playwright against a production build in Chromium, Firefox and WebKit as supported. Include Windows 11 Edge or Chrome manual checks. | Missing secrets, blocked storage, worker asset failure, interrupted import, refresh and recovery |
| Human review | Keyboard, screen reader, visual contrast, labeled edges, AI support and reproducibility review | Misleading “safe” language, unreachable actions, confusing evidence, inaccessible graph |

Run `npm run lint`, `npm run typecheck`, `npm run test` and `npm run build`. Use `npm run test:e2e` for browser coverage, including a production worker smoke test. Scope fast checks to each change. Run the full applicable set at gates. Preserve failure details without source or credentials. Distinguish passed, failed, blocked, skipped and not applicable.

## Acceptance scenarios

1. **No secrets.** Clean profile → open labeled sample → search `calculatePortfolioValue` → inspect S7 → navigate to P2–5 → compare A and B → inspect historical O and runnable T → export. Verify no AI request at any step. Use only the part available in each phase.
2. **Private ZIP.** Instrument browser network, worker requests, storage, history and logs with synthetic sentinels. Import, parse, search, compare, export and close. Verify no repository-dependent network payload or unsolicited persistence. Repeat with explicit local save, reload and forget. Inspect all dependent stores.
3. **Boundary handling.** For each limit test below, equal to and one over. Cover 25 MB compressed, 50 MB actual expansion including exclusions, 500 sources, 500 KB per source, proposed entry/time caps, 300 initially visible nodes and one active job. Grouping must preserve analytical reach. Check malformed paths, nested archives, symlinks, duplicates, ignored binaries and missing declarations without executing anything.
4. **Resilience.** Cancel during scan, parse and layout. Deliver obsolete events out of order. Close during staged save, evict storage and fail a migration. The last ready state survives or the UI explains what to reimport. Force syntax-only mode and verify uncertainty in all exports.
5. **Public import.** Stub canonical and invalid URLs, branch names with slashes, pinned commits, private or missing repos, unexpected redirects, partial trees, CORS denial, disappearing blobs, 403 and 429. Validate ZIP fallback and zero sign-in token forwarding.
6. **Cloud isolation.** Two users and a signed-out browser attempt list, update and delete. Check owner filters and uniform foreign/absent responses. Confirm cascade boundaries, no sensitive columns in summaries and independent deletion controls. Verify sign-out invalidates session and answer history.
7. **Accessibility.** Complete keyboard-only flow via evidence list. Check screen-reader labels, splitters, zoom, focus return, error announcements, both themes, reduced motion and narrow screens. Test read-only mobile fallback and hostile Markdown/diagram labels.

## Correctness experiments

### Parser and graph

Freeze the supported grammar and score declarations by snapshot, path, kind, scope and span. Compare a normalized set of edge tuples (snapshot, source, relation, target, site, evidence class) against manually labeled truth. Score resolved and inferred predictions separately, score unresolved reason/location pairs and log unsupported cases explicitly. Report both site-level and unique endpoint counts. Never improve apparent recall by silently dropping unknowns.

- Validate 15/14 project files, 12/11 internal imports and 12/11 resolved calls in A/B. Require the named X/Y and left/right cycles and the three specified diagnostics. Confirm exact alias targets, reciprocal adjacency, no cross-version edges and one site per reported justification.
- Add isolated cases for same-name declarations, nested callbacks, React JSX, routes, path aliases, re-exports, type-only imports, external packages, invalid syntax, dynamic dispatch, CRLF and Unicode. Test malformed coverage and stale manifests.
- For small generated graphs compare BFS distances against an independent exhaustive path check. Verify DFS visits each reachable vertex once, SCC membership by mutual reachability and every condensed edge respects topological order. Include disconnected and cyclic inputs.

For each labeled set let TP be matched predictions, FP extra predictions and FN missed labels. Precision = TP / (TP + FP). Recall = TP / (TP + FN). Report raw counts, per-project scores and pooled counts. Record zero denominators as **unavailable**. Require exact agreement for the controlled supported fixture. Publish any real-project discrepancies without claiming universal accuracy.

### Change impact

Label edits before running analysis. Compare incoming file traversal against symbol traversal on the same changes, then separately include inferred routes. Project both outputs onto the same file universe for file-level comparisons and also score symbol-level paths. Exclude seeds from dependent counts. Verify path length, version, evidence site and confidence class. Count false alarms and misses separately.

In A verify S7 and T4 direct, C6 and I4 at distance two, R4 at three and inferred U4 at four. Assert no sibling propagation. In B retain old-only deletion evidence solely via A. Cover comment-only and module edits, ambiguous renames, additions, line shifts, multiple changed seeds, capped traversal and unknown call targets. A passing test cannot prove the absence of impact.

### Test recommendation and research design

**Question.** At an equal runtime budget, does adding symbol paths and prior per-test coverage detect more regressions than file dependency selection?

1. Use PaperTrade for correctness. Select additional licensed projects with reproducible tests and record inclusion criteria, language, framework, revision and exclusions. Run only independently trusted projects in a separate controlled local evaluation environment. The product never executes imported code.
2. Freeze a clean baseline, identify flaky tests through repeated unmodified runs and record exclusions with reasons. Collect per-test coverage and timings **before** introducing each change. No evaluation-run coverage may inform selection. Aggregate coverage is ineligible. For controlled mutations, plan from the clean base and changed ranges. Keep later observations for evaluation only.
3. Use one reviewed fault at a time, e.g. change a rounding rule or boundary. Reset to baseline between runs. Run the complete suite for each fault to determine detectable faults. Record equivalent, invalid and undetected faults separately. Never discard difficult faults merely because a selector missed them.
4. Compare full suite as reference, file-only BFS, Jest related tests when supported, static symbol paths and static plus prior coverage. Freeze tie rules and baseline ordering before measuring. Use the same runner, environment and concurrency. If Jest is inapplicable report it separately.
5. Predeclare budgets after pilot, for example 10%, 25% and 50% of clean suite time. Use prior median file durations to choose an ordered prefix that fits. Stop at the first item that would exceed the estimate. Record actual elapsed time and overruns. For an equal-wall-time comparison count only failures observed by the common cutoff. Include selection overhead separately.
6. Measure selected runtime, number of files, time to first failure, missed failures and retained detection = faults detected by selected tests / faults detected by the full suite. Treat no observed failure as censored at the cutoff. Compare paired faults per project, show absolute differences, sample sizes and variability. Avoid statistical significance claims for a small sample.
7. Report threats including synthetic faults, fixture bias, tooling differences, dynamic calls, correlated faults, stale mappings and device performance. Preserve failed examples and explain a counterexample in the viva.

### Assistant evaluation

Use fixed permitted sample questions, reference answers and expected spans. Compare keyword-only retrieval with graph-assisted retrieval under the same model, settings, token cap and questions. Measure retrieval hit rate, supported factual claims / checked claims, correct cited passages / cited passages, missing evidence disclosures and answer correctness. Review factual correctness separately from ID validity, preferably blinded to method. Record reviewer disagreement and unavailable metrics.

Use deterministic doubles for unknown references, instruction-like comments, excessive context, invalid origin, ineligible audience, cache separation, duplicates, last-slot concurrency, timeouts, reset across Pacific daylight saving and 429 cooldown. Assert zero external calls for local operations and cache hits, at most one per confirmed submission. Check effective caps of 5 per user per day, 2 per rolling minute, 8,000 input, 800 output and a 20% daily provider reserve. If live use is ineligible, report retrieval and adapter checks only. Never present a stub response as model evaluation.

## Performance and reproducibility

Profile small, intermediate and near-limit projects including dense graphs and deeply nested sources. Include beyond-limit rejection without allocating a full oversized graph. Start with a pilot, then predeclare target devices and acceptable timing/memory thresholds before the main study. Proposed minimum is five cold and five warm trials per device and size, with more trials before estimating tail behavior. Clear app caches for cold runs. Use identical snapshot and settings for warm runs.

Measure initial assets, import time, parse and resolution time, first interactive graph, main-thread long tasks, memory where available, cancellation latency, reanalysis time, storage growth, network bytes and failure rate. Compare full semantic and syntax-only modes separately. Capture median and range, never substitute a zero for unavailable memory. Check cleanup across repeated opens. Revisit input limits with evidence.

For each run record revision, fixture/version hash, expected-label revision, browser, OS, CPU, RAM, dependencies, runner, mode, settings, seeds, budget, timestamps, outputs and exclusions. Keep sanitized raw measurements, method changes and reproducible instructions with the academic report. Exclude private source, credentials and personal data. See [roadmap gates](ROADMAP.md).

## Phase 3 checks

Run these from a development checkout without provider settings. Do not use a real account or configured database for automated destructive tests.

~~~powershell
npm run prisma:validate
npm run prisma:generate
npm run test:migration
npm run lint
npm run typecheck
npm run format:check
npm run test
$env:PLAYWRIGHT_CHANNEL = 'chrome'
$env:E2E_PRODUCTION = '0'
npm run test:e2e
npm run build
$env:E2E_PRODUCTION = '1'
npm run test:e2e
~~~

- [Migration smoke](../scripts/check-migration.mjs) creates an in-memory PostgreSQL instance on a random loopback port, overrides both database URLs for child processes only and runs Prisma deploy, the read-only check and migration status. [Backend integration](../tests/integration/backend.test.ts) separately applies the SQL in memory, uses PrismaPg, and exercises relationships, uniqueness, ownership, expiration, account deletion, validation, CSRF and a disabled provider. Auth.js uses an isolated request context to verify the generated authorization URL and logout. No authorization code is exchanged.
- [IndexedDB tests](../tests/unit/local.test.ts) exercise first use, persistence after reopening, guest and two-user isolation, report storage, rollback on a duplicate file, selective cleanup, stale versions, corruption and eviction. Quota and upgrade messages are simulated. Real browser quota saturation and blocked upgrades across old app versions still need device checks.
- [Browser tests](../tests/e2e/persistence.spec.ts) exercise login fallback, mobile width, guest save, rename, both revisions, reload, report lifecycle, cancellation and scoped erasure. Intercepted session responses exercise authenticated rendering, preferences, missing source, expiry and sign-out. Existing suites cover the production worker, guest tools, themes, navigation and responsive routes. The credential-free health test expects a generic unavailable response from protected endpoints.
- Run the [live verification checklist](ENVIRONMENT_SETUP.md) separately after credentials and a disposable branch are available. Verify two distinct identities, denied consent, persistence on another browser, session revocation and cloud-only deletion. Never log cookies, tokens, connection strings or provider callbacks. Live Neon, GitHub and hosted deployments remain unverified.

## Phase 4 ingestion

Run the standard checks above. [Scanner tests](../tests/unit/ingestion.test.ts) use generated ZIPs and controlled REST responses. Cover unsafe paths, depth, count, invalid encoding, bounds, cancellation, slash refs, pinned reads, truncation, quota, partial results, filtering, line counts, dependency evidence, history and ownership. [Browser tests](../tests/e2e/ingestion.spec.ts) exercise the local ZIP path, network sentinel, statistics, actual Monaco lines, mobile width, refresh, snapshot ID and removal. A mocked account test cancels a pending fetch and checks that a cloud failure preserves the local import. PostgreSQL tests use only isolated databases.

Live public reads are opt-in. With Chrome installed, run from PowerShell after a production build.

~~~powershell
$env:PLAYWRIGHT_CHANNEL = 'chrome'
$env:E2E_PRODUCTION = '1'
$env:LIVE_GITHUB = '1'
npm run test:e2e -- ingestion.spec.ts
Remove-Item Env:LIVE_GITHUB
~~~

Only public GitHub reads are made. This test imports p-limit and TriageDesk in disposable browser contexts. It checks completed retrieval, source search, persistent snapshot identity and local deletion. Upstream revisions and counts may change. Test credentials are unnecessary. A provider-configured installation skips the unavailable-provider test. Use an isolated environment without accounts for that negative case. Do not change a real environment file or run migration tests against a user's database.

Before increasing limits, measure memory and cancellation under full-size fixtures on physical devices. Review blocked native streams, malformed central records, forged size fields, symlinks, encrypted ZIPs, nested compressed inputs, quota eviction and large searches across browser engines. These are ongoing hardening checks.

## Phase 5 verification

Run `npm run test -- tests/unit/semantic.test.ts --reporter=verbose --silent=false` for [controlled evaluation](ANALYSIS_EVALUATION.md). The ingestion suite adds transaction rollback and cache isolation. Browser coverage in [semantic.spec.ts](../tests/e2e/semantic.spec.ts) and [ingestion.spec.ts](../tests/e2e/ingestion.spec.ts) exercises production and development workers, source navigation, persistence and cancellation. LIVE_GITHUB=1 opts into public read-only requests. Use Chrome and the production flag after building. No imported source is executed. See [manual checks](SEMANTIC_ANALYSIS.md).

## Phase 7 architecture map

Use `npm run test -- tests/unit/scene.test.ts` for projections, traversal, placement and display limits. Use `npm run test:e2e -- map.spec.ts` with `PLAYWRIGHT_CHANNEL=chrome` for a local ZIP, selection, source jumps, saved links, downloads and desktop and phone screenshots. Set `E2E_PRODUCTION=1` after building to exercise bundled workers. Include `ingestion.spec.ts` with `LIVE_GITHUB=1` for public repository checks. Inspect node readability, label clearance and selected-node visibility after resizing. Compare the underlying graph with the displayed subset before interpreting counts.

## Phase 8 · Imported source

Run npm run test -- tests/unit/source.test.ts tests/unit/ingestion.test.ts for alias resolution, duplicate names, bounded search and editor partition checks. Run npm run test:e2e -- source.spec.ts semantic.spec.ts ingestion.spec.ts map.spec.ts with Chrome for ZIP, keyboard, map and local link navigation. The public fixture flag from Phase 7 enables p-limit and TriageDesk. Review desktop and phone captures. Search returns the first non-empty match per matching line up to 100 lines. The query limit is 120 UTF-16 units and search execution is limited to 1.8 seconds after worker readiness. ZIP and public GitHub checks disconnect the browser after opening Code Explorer and before the first search. The initial app load and fetching GitHub files still require connectivity.

## Phase 9 · Change impact

Run npm run test -- tests/unit/impact.test.ts tests/unit/ingestion.test.ts --reporter=verbose and compare with [manual results](ANALYSIS_EVALUATION.md). Run npm run test:e2e -- impact.spec.ts ingestion.spec.ts with Chrome. Set LIVE_GITHUB=1 for the public smoke cases and E2E_PRODUCTION=1 after a successful production build. The two-ZIP case checks a deletion marker in Monaco, cancellation, cache reuse, filtered paths, graph entry, base line 2, JSON and Markdown downloads, print-frame evidence, mobile width and an outbound sentinel. The test checks printable content. The operating system PDF save dialog is manual.

## Phase 15 · Verification

Run npm run prisma:validate, npm run prisma:generate, npm run test:migration, npm run lint, npm run typecheck, npm run format:check, npm run test and npm run build. The migration harness uses disposable PGlite. For Chrome set PLAYWRIGHT_CHANNEL=chrome and E2E_PRODUCTION=1 in an isolated process with AI disabled and account settings empty. Run npm run test:e2e with an ignored output directory. LIVE_GITHUB=1 opts into two public read-only imports. Never enable live Gemini for this suite. See [actual results](PRODUCTION_READINESS.md).

The [worker startup test](../tests/e2e/worker-startup.spec.ts) pauses real worker bootstrap requests and advances the page clock by 95 seconds per job. It verifies ZIP import, compiler analysis and graph layout, including changing filters while waiting. Set LIVE_GITHUB=1 to also exercise a public p-limit snapshot. These delays simulate elapsed time and do not measure network throughput.
