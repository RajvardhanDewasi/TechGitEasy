# Phase 5 measurement record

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
