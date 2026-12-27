# Production readiness · Phase 15

**NO-GO for hosted production.** An isolated local demonstration is supported. The production domain, GitHub callback, reconnecting authenticated browser, live Neon schema and real project eligibility have no hosted evidence. Keep optional services off until their gates pass. No deployment, schema change, live Gemini use or credential edit was performed.

## Feature matrix

| Scope | Evidence | Boundary |
|---|---|---|
| 0–2 workspace and sample | Next production routes, navigation, theme and viewport tests | Scripted walkthrough stays separate |
| 3 identity and persistence | PGlite migrations, database session expiry, logout, CSRF, ownership, mock account UI, IndexedDB reopen and removal | No OAuth code exchange or hosted database |
| 4 ingestion | ZIP and public import scenarios, cancellation and invalid input | Public GitHub availability varies |
| 5–8 semantics, graph and editor | Controlled symbols, resolution, graph algorithms, browser worker, source navigation and exports | Static JavaScript and TypeScript subset |
| 9 impact | Two-revision comparisons, evidence paths, cache and report checks | Potential effects only |
| 10 assistant | Mock provider, duplicate and concurrent reservations, citations, local search | Approved sample only for optional AI |
| 11–12 quality and regression | Controlled complexity, cycles, coverage inputs and test selection | No execution of imported tests |
| 13 publications | Downloaded files, printable layout and restored history | Browser PDF pagination varies |
| 14A–C reviews, timeline, indexing | Mocked fork, immutable merge base, ZIP versions and clean rebuild equivalence | No live PR or remote history pagination exercise |
| 14D–G rules, onboarding, static flow, comparison | Rule validation, progress save, playback, comparison JSON | No runtime trace |

## Audit disposition

See [finding register](TECHNICAL_AUDIT.md). No critical issue identified in the reviewed paths. Six fixes address one high, three medium and two low findings. Remaining issues are high G (hosted authentication and database), medium H (provider eligibility and quotas) and low I (device and scale envelope). No live contention benchmark, independent user study, screen reader audit or cross-browser certification was performed. Existing [fixture results](ANALYSIS_EVALUATION.md) remain scoped to their labeled inputs.

## Measurements

- Prisma 7.10.1 validation and generation passed. The disposable loopback migration harness passed deploy, database checks and migration status for both migrations. No application URL was used by the harness.
- Lint and strict typecheck passed. Vitest passed 112 tests in 28 files after changes, up from 111 baseline. Production Next build generated 30 pages. All eleven API handlers specify Node.js.
- The largest compiler and Monaco JavaScript chunks remained 3,462,275 and 2,421,933 bytes respectively. Local gzip estimates are 981,982 and 603,578 bytes. These individual lazy assets do not measure initial route transfer.
- A synthetic membership microbenchmark averaged 79.88 ms for array lookup versus 0.49 ms with indexed membership. Five iterations filtered 5,000 identical ordered strings of the form src/module/N against themselves, constructing a Set each iteration in both trials. The code now indexes cycle lists once per comparison. This isolates lookup cost and exceeds the import file cap. It cannot predict whole-project speedups.

## Production browser evidence

Chrome passed all 45 scenarios in 2.9 minutes. The overview passed overflow, console and hydration checks at 390, 768 and 1440 pixels in dark and light themes. Captures were visually reviewed. The semantic cancellation fixture reported renderer heap samples of 16,066,340 and 55,314,280 bytes and 35 ms cancellation. These are samples, not peak memory or leak measurements. Formatting passed and 466 relative Markdown path occurrences resolved in README and docs.

| Live read-only GitHub import | Commit | Accepted / discovered | Nodes / edges | Unresolved sites | Graph time |
|---|---|---|---|---|---|
| sindresorhus/p-limit | a8a6fbec4e0e866d6d779b10889bb4f5567e70eb | 11 / 16 | 533 / 626 | 391 | 5.4 ms |
| RajvardhanDewasi/TriageDesk | 38f6ca41d37bf6c739955a2af5e1757287d494c7 | 129 / 152 | 2,513 / 3,215 | 2,243 | 16.8 ms |

Both imports exercised saved analysis, architecture, impact, source and reopening. Graph time excludes network, parsing and rendering. Unresolved sites remain visible and do not count as verified links. No imported code ran. PR responses and account UI were mocked separately.

## Production checklist

- [ ] Confirm personal non-commercial use, runtime Node 24.x and current [provider limits](DEPLOYMENT.md). Use npm ci with postinstall Prisma generation and npm run build. Keep browser assets same-origin. Review generated asset budgets, function logs and transfer after authorization.
- [ ] Leave server credentials absent for a guest deployment. Environment filenames are ignored except .env.example. Never expose provider secrets through a public variable or share credentials across preview and production.
- [ ] For accounts set pooled DATABASE_URL and a direct migration-only DIRECT_URL. Back up and check existing migration history before applying 20261223000000_foundation and 20261224000000_pending_metrics in order with npm run db:deploy. Check status and npm run db:check on an authorized isolated target first. Never reset a production database.
- [ ] Set NEXTAUTH_URL to the exact canonical HTTPS origin, AUTH_SECRET to a strong independent secret, and AUTH_GITHUB_ID and AUTH_GITHUB_SECRET from a production OAuth app. Register the same homepage origin and its /api/auth/callback/github callback. Verify secure cookies, reload, expiry, sign-out, account separation and guest fallback. See [account setup](ENVIRONMENT_SETUP.md).
- [ ] Leave AI_ENABLED=false unless the [Gemini setup](GEMINI_SETUP.md) is approved. The local model identifier matches gemini-3.5-flash-lite. Verify GEMINI_MODEL, GEMINI_API_KEY, AI_ELIGIBILITY_VERIFIED, AI_FREE_PROJECT_VERIFIED and AI_ALLOWED_USERS privately. Set AI_USER_RPD and AI_USER_RPM within 5/day and 2/minute. Supply actual project allowances as AI_GLOBAL_RPD, AI_GLOBAL_RPM and AI_GLOBAL_TPM. The server applies the 80% cap. Use a dedicated unbilled project, review consent, cache isolation, deduplication and cooldown. No arbitrary repository excerpts.
- [ ] Recheck guest and account workflows, network privacy, local exports, mobile layout, performance budgets and rollback on an authorized host before changing this decision.

## Phase 16A addendum

The [guest preview configuration](VERCEL_SETUP.md) passed [local checks](DEPLOYMENT.md). Production remains NO-GO. A preview-only authorization requires an established project with deployment history. No hosted verification has occurred.
