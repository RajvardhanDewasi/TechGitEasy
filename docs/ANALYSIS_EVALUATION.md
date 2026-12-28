# Analysis evaluation

## Semantic resolution

Windows · Intel Core 5 210H · Node 24.14.1 · TypeScript 6.0.3 · 24 December 2026. Run `npm run test -- tests/unit/semantic.test.ts --reporter=verbose --silent=false`. The [fixture strings and labels](../tests/fixtures/semantic.ts) were written before the analyzer. The [scorer](../tests/unit/semantic.test.ts) removes one matching expected item per hit. A duplicate prediction beyond the labels is a false positive. Unmatched labels are false negatives. Precision is TP / (TP + FP), recall is TP / (TP + FN), F1 is 2TP / (2TP + FP + FN). A zero denominator yields null.

| Exact comparison | Scope | TP | FP | FN | Precision | Recall | F1 |
|---|---|---:|---:|---:|---:|---:|---:|
| Internal file imports including re-export, source and target paths | B | 2 | 0 | 0 | 1 | 1 | 1 |
| Declaration path and name | A | 3 | 0 | 0 | 1 | 1 | 1 |
| Resolved call file and line to declaration path and name | A | 2 | 0 | 0 | 1 | 1 | 1 |
| Route method and path | E and F | 3 | 0 | 0 | 1 | 1 | 1 |
| Component path and name | D | 2 | 0 | 0 | 1 | 1 | 1 |

These five tiny subsets are deliberately simple regression checks. There were no false positives or false negatives within the scored projections. The labels do not cover all extracted records, symbol metadata, line-level route accuracy or production projects. No general accuracy estimate follows. A separate test checks the B alias at line 7 against the original declaration at lines 2–5.

Across A–J there were 24 JS or TS family files. 23 had no syntax errors (95.8%). One intentionally malformed file produced a diagnostic. 8 of 23 call and new sites resolved (34.8%). This denominator includes external and deliberately unknown calls. An unknown receiver stays unresolved even when multiple methods share its name. Dynamic imports, cyclic stars, callbacks and type-only bindings have separate tests.

| Case | Purpose | One run, ms |
|---|---|---:|
| A | declarations, imports, calls | 23 |
| B | alias, inherited config, barrel and index | 5 |
| C | local shadowing, methods, callback | 13 |
| D | JSX, hook, memo | 5 |
| E | Express nested mounts and middleware | 7 |
| F | Next file conventions | 3 |
| G | Prisma candidates | 3 |
| H | errors, cycles and missing dependencies | 4 |
| I | CommonJS and mixed extensions | 3 |
| J | CRLF, LF, Unicode and nested expressions | 3 |

Total 69 ms in one sequential process with the compiler already imported. Each case gets a fresh program. Rounding, warm caches and scheduling affect these readings.

## Production Chrome smoke measurements

Run `npm run build` and then in PowerShell use the following with public read access.

~~~powershell
$env:PLAYWRIGHT_CHANNEL='chrome'
$env:E2E_PRODUCTION='1'
$env:LIVE_GITHUB='1'
npm run test:e2e -- --output=test-results/prod-semantic --reporter=list
~~~

| Repository and pinned commit | Clean / supported | Functions | Classes | Resolved / all calls | Processing |
|---|---:|---:|---:|---:|---:|
| p-limit `a8a6fbec4e0e866d6d779b10889bb4f5567e70eb` | 6 / 6 | 172 | 2 | 103 / 494 | 146 ms |
| TriageDesk `38f6ca41d37bf6c739955a2af5e1757287d494c7` | 85 / 85 | 642 | 1 | 646 / 2,846 | 495 ms |

The test resolves the current default branch each run. Check its printed hash before comparing. These timings exclude downloading, startup, storage and UI. Both reported zero routes under the implemented rules. TriageDesk reported partial semantic coverage even though all supported files parsed. An unresolved module can coexist with clean syntax. Neither repository was executed or manually labeled. No conclusion about their actual endpoint counts follows.

In the production ZIP test Chrome reported renderer heap used of 11,141,644 bytes after first analysis and 17,309,224 after navigation, refresh, rerun and cancellation. The test observed zero active dedicated workers after completion and cancel. The cancel click through observing worker cleanup took 142 ms including Playwright overhead. These snapshots span different page lifetimes and exclude worker peak memory. They cannot establish a leak rate, peak usage or upper safe input size. See [limits and unsupported cases](SEMANTIC_ANALYSIS.md).

## Phase 9 · Hand-labeled impact paths

Run npm run test -- tests/unit/impact.test.ts --reporter=verbose. The [evaluation](../tests/unit/impact.test.ts) uses the fixed [manual labels](REFERENCE_FIXTURE.md), independent of the demo impact calculator. Phase 5 reads inert A and B source strings and Phase 6 builds fresh graphs. Each positive is a dependent name, exact reverse hop count and runtime or inferred layer for a specific seed and revision. File and type passes are excluded from semantic scoring. These labels are unique within each case. There is no defined true-negative population. No accuracy estimate for arbitrary repositories is justified.

| Seven queries, depth 12 | TP | FP | FN | Precision | Recall | F1 | Median trace ms |
|---|---:|---:|---:|---:|---:|---:|---:|
| Original ambient app | 20 | 0 | 10 | 1.000 | 0.667 | 0.800 | 0.306 |
| Explicit Express factory | 30 | 0 | 0 | 1.000 | 1.000 | 1.000 | 0.154 |

The second run uses the [Phase 6 control](../tests/unit/graph.test.ts) that replaces two blank lines with an Express import and factory without moving R4. The original has no verifiable Express origin. It lacks HANDLED_BY and the corresponding inferred REQUESTS path. The engine does not infer an API from a variable named app. Both runs used the same labels. Precision = TP/(TP+FP), recall = TP/(TP+FN), F1 = 2TP/(2TP+FP+FN).

| Query | Both runs found | Expected additional paths found only with explicit Express |
|---|---|---|
| A and B calculatePortfolioValue, two queries | getSummary and checkValue 1, portfolioController and checkSummary 2 | GET /portfolio 3, PortfolioCard 4 inferred |
| A legacyFee | getSummary and checkFee 1, portfolioController and checkSummary 2 | GET /portfolio 3, PortfolioCard 4 inferred |
| B roundCents | calculatePortfolioValue 1, getSummary and checkValue 2, portfolioController and checkSummary 3 | GET /portfolio 4, PortfolioCard 5 inferred |
| A getSummary | portfolioController and checkSummary 1 | GET /portfolio 2, PortfolioCard 3 inferred |
| A left | right 1 | None |
| A checkFee | None | None |

One local Node 24.14.1 / Vitest 5.1.2 run on Intel Core 5 210H, Windows, 2026-12-24. One performance.now interval per query on already built graphs, including all passes. In table order the original took 1.683, 0.309, 0.306, 0.190, 0.155, 0.201, 0.326 ms. The explicit variant took 0.225, 0.302, 0.247, 0.154, 0.113, 0.140, 0.135 ms. No worker transport, parsing, rendering or database time. Order and warmup can affect this small sample.

The A calculation's separate file pass finds seven modules, including unrelated label and fee tests. Neither is a semantic caller. Comparison detects changes to P and S, deletion of O, implementation edits to calculation and summary, removal of legacyFee and checkFee, and addition of roundCents. S8 remains in the base path. Additional cases test duplicate and renamed declarations, ambiguous file moves, type-only imports, a shorter inferred alternative, comments, signatures and syntax-sensitive returns. These cases and public import smoke tests are outside the precision denominator.

## Phase 11 · Maintenance evidence

Five automated quality tests compare observed values with hand labels in tests/unit/quality.test.ts.

| Case | Expected and observed |
|---|---|
| Both fixture revisions | calculatePortfolioValue 2, describePosition 1, unusedLabel flagged as a candidate and two cyclic modules |
| Nested control flow | Outer complexity 3, inner 4, both depth 2, two outer parameters, one comment line and unreachable candidate on line 6 |
| Strict limits | Only inner exceeds 3. A 50-line function passes and 51 triggers review |
| Duplicate windows | 39 tokens do not match, 40 with different trivia match once, overlapping sites excluded |
| Type-only and entry conventions | No coupling or unused route warning |
| Two imports from one module | One unique outgoing neighbour, one incoming on target, one internal edge out of three calls and spare flagged |

Chrome imported a ZIP with project-owned quality-report.ts and controlled TypeScript files. Reopening the saved repository restored the analysis. Lowering complexity to 1 surfaced the two-path function. Markdown and JSON contained the symbol, Monaco opened line 2 and React Flow displayed the graph. The test watched for AI requests and a source sentinel. These are fixture checks only. No population accuracy, browser capacity or predictive maintenance claim follows.

## Phase 12 · Regression selection pilot

The [pre-existing hand labels](REFERENCE_FIXTURE.md) define relevance as direct or indirect semantic exercise of the selected declaration. The denominator is an edit and active test-file pair. For A calculation the relevant files are T and I among five, for A legacy fee O and I among five, and for B calculation T and I among four. The same file may occur in several edits. No execution labels were inferred from the analyzer.

tests/unit/recommend.test.ts enumerates the labeled sets independently of trace output. Static depth was six. Precision is relevant selections divided by selections, recall is relevant selections divided by six, and reduction is one minus selected pairs divided by fourteen. Figures are micro-averaged across the three edits.

| Static strategy | Selected | Relevant selected | Precision | Recall | Selection reduction |
|---|---:|---:|---:|---:|---:|
| Runtime file imports | 11/14 | 6 | 54.5% | 100% | 21.4% |
| Function evidence, High and Medium | 6/14 | 6 | 100% | 100% | 57.1% |

The second row measures a prioritization cutoff. The dashboard also shows weaker Low evidence for review and includes it in checklists. Reduction counts file pairs, not saved runtime. The related revisions are small and synthetic. This pilot cannot establish general accuracy, fault detection or time to failure.

Separate checks matched T then I then O then Z for A calculation. Matching synthetic coverage promoted T while O's unrelated P11 range did not qualify. A fee ranked O then I then Z then T. B rejected A evidence as stale. Combined head ranking was T then I then Z and the removed O stayed historical. Tests covered aliases through a barrel, skipped cases, filename-only candidates, shadowed test names, absent cases, truncated traversal, comment-only changes, path rejection and aggregate coverage denial. Chrome exercised local ZIP import, restored discovery, LCOV record counts, search, Markdown and JSON download and Monaco navigation. No imported code ran.

## Phase 14 · Workspace extensions

The controlled revisions.test.ts fixture compares normalized incremental and clean analysis with reverse invalidation, configuration fallback and an unrelated region. Seven alternating pairs on 63 modules yielded median warm reuse 122.46 ms versus 132.13 ms full (7.3% lower). An earlier run measured 153.55 versus 156.68 ms (2.0%). These timings include planning with precomputed hashes and available syntax trees, exclude worker startup and storage, and do not establish a cold-cache speedup. Browser tests exercise a mocked public fork and two ZIP versions. No live GitHub quota measurement or runtime trace was used.
