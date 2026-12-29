# Phase 15 · Technical audit

> Phase 16E supersedes earlier fixture workflows. Use a real public import or local ZIP. Live Gemini generation has no eligible revision. Keep AI disabled. See the [current production audit](PRODUCTION_EXPERIENCE_AUDIT.md).

The starting checkpoint was Phase 14 with a clean working tree. Baseline Prisma validation, generation, typecheck and 111 tests passed. See [advanced tools](ADVANCED_TOOLS.md) for the extension scope. The matrix in [readiness](PRODUCTION_READINESS.md) separates simulation and live evidence.

## Findings and remediation

| ID | Severity | Evidence and affected files | Remediation | Status |
|---|---|---|---|---|
| A | High | workers/semantic.worker.ts trusted matching snapshot and repository alone before reusing declarations. semantic/index.ts accepted missing or duplicate files. | Validate manifest, complete source membership and ranges before reuse. | Resolved |
| B | Medium | analysis/graph/build.ts accepted duplicate node keys, fractional positions and missing file membership in malformed cache records. | Validate keys, positions and membership. | Resolved |
| C | Medium | workspace/revision-job.ts lacked startup, message decoding and postMessage recovery. Late errors could cancel another worker. | Guard by identity and release on every terminal event. | Resolved |
| D | Medium | workspace/versions.tsx retained every fetched tree, offered page 101 beyond the API guard and retained stale errors. | Bound memory and page requests, clear transient errors. | Resolved |
| E | Low | analysis/evolution.ts scanned the opposite cycle list for every cycle. | Use indexed membership. | Resolved |
| F | Low | workspace/versions.tsx growth meters lacked accessible names. | Label each side and verify in Chrome. | Resolved |
| G | High | Hosted callback, secure cookie continuity, Neon migration state and environment consistency lack live evidence. | Verify on an authorized deployment against an isolated project before enabling accounts. | Blocked |
| H | Medium | Server quota checks cannot prove actual project allowance, billing or audience eligibility. | Keep AI disabled until independently confirmed. | Blocked |
| I | Low | Large lazy assets and small fixture coverage limit device capacity conclusions. | Profile slower devices separately before widening limits. | Deferred |

## Regression evidence

A and B are covered by revisions.test.ts and graph.test.ts with missing, repeated, stale and fractional records. C uses an injected browser worker constructor failure in revisions.spec.ts. D has explicit UI bounds checked by inspection. Live history saturation remains untested. E uses the existing introduced and resolved cycle assertions plus the [isolated measurement](PRODUCTION_READINESS.md). F adds a named meter assertion to the timeline test.

## Scope and trust review

Checked application routes, imports, analysis workers, workspace views, local storage, Prisma migrations, server handlers and tests. Source scan found no TODO, FIXME or hash-only links in src. The scripted walkthrough and PaperTrade answers are intentional. This review samples interactions and failure states. It does not certify every control, browser or repository.

Server identity checks expiry and database sessions. API mutations check origin and expected identity. Repository reads and writes use owner constraints. The reusable Prisma adapter limits each runtime to three connections, so scaling still requires a pooled URL. IndexedDB v9 uses scoped keys and full erasure iterates all stores. Local state and cloud deletion remain separate.

AI settings require the allowlist, reviewed sample, explicit flags and configured caps. The server reconstructs approved excerpts, limits prompt bytes to 3,000 and output to 800 tokens, reserves 8,800 units under a transaction lock and restricts global budgets to 80% of configured limits. Reservations are conservative estimates. Failures can consume capacity. Other users of the same provider project bypass these local counters. No provider request or production database query is required to run this review.

