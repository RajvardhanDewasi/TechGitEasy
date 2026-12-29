# Working on TechGitEasy

TechGitEasy is Rajvardhan Dewasi's B.Tech capstone. Help a developer understand JavaScript and TypeScript, identify possible effects of an edit and choose regression tests. Keep every finding explainable from source evidence. Explain important choices in language a student can defend in a viva.

## Production experience

Only user imports and approved user metadata belong in the workspace. Never seed a repository, match an old fixture by display name or reintroduce its tour. Keep historical fixtures under tests/fixtures/legacy. Preserve the legacy storage schema. The homepage uses the curated TechGitEasy snapshot only. Run npm run architecture and npm run architecture -- --check when its imports change. Review [the production audit](docs/PRODUCTION_EXPERIENCE_AUDIT.md) before changing eligibility, routing or saved selection.

## Release controls

Use [appConfig.features](src/config/app.ts) as the release source of truth. Code Quality, Documentation Generator and Reports are temporarily disabled. Keep API Explorer in Explore. Never enable a paused tool through a shortcut, preview, command or deep link. Preserve its data and shared utilities, including independent graph, impact and test exports. Rebuild and run the gated browser suites before restoring a page. Settings section hashes must contain only public section names. Keep account sync explicit and local deletion separate from account deletion.

## Start every phase here

1. Read this file, the complete [primary specification](TechGitEasy_Specification.md), [roadmap](docs/ROADMAP.md) and [progress](docs/PROGRESS.md). Inspect the tree, applicable instructions, existing changes and implementation. Preserve the user's work.
2. Check the current authorized phase against its prerequisites. **Stop at each phase boundary.** Phase 0 authorizes documents only. Start Phase 1 only on explicit user instruction. Do not silently combine, skip or advance phases.
3. Read the relevant design documents and [fixture](docs/REFERENCE_FIXTURE.md). Define the smallest verifiable tasks and expected answers first. Surface material conflicts and record changes to decisions. The specification governs project requirements subject to explicit user updates.
4. Add appropriate tests, implement within scope and run applicable checks. Fix failures, verify each acceptance item and record evidence and gaps. Keep unfinished features hidden. Mark synthetic examples clearly. No invented findings, metrics, credentials, commands run or passing results.
5. Update affected documents, roadmap boxes and progress with changed files, actual checks, limitations and next step. Give a concise report with a focused Conventional Commit suggestion. Wait for the next instruction. Never push, publish, post review comments or deploy a preview without explicit authorization.

## Engineering rules

- Windows 11 and npm first. Use compatible stable releases. Before adoption check official compatibility, licensing, notices, limits, privacy and free availability. Record sources in [decisions](docs/DECISIONS.md) or [deployment](docs/DEPLOYMENT.md). Add only what this phase needs. Commit the lockfile when created.
- Target ₹0 within personal non-commercial free tiers. No paid fallback, dedicated backend, permanent Python process, paid vector store or mandatory account. The credential-free homepage and local import must work when all integrations are unavailable.
- Use Next.js App Router, React and strict TypeScript. Keep route handlers on Node.js. Keep UI, worker transport, pure analysis, local storage and server modules separate per [architecture](docs/ARCHITECTURE.md). No Node filesystem dependency in browser analysis. Load heavy libraries on demand.
- Use named types, validated `unknown` inputs, discriminated message variants, exhaustive handling and deterministic ordering. Prefer small pure functions and explicit units. Use PascalCase components and types, camelCase values and functions, uppercase relation names. Document invariants, evidence rules and complexity where algorithms change. Preserve one-based display lines and half-open offsets.
- Maintain keyboard access, readable evidence lists, focus, contrast and reduced motion. No inactive controls pretending to work. Keep graph display limits independent of data completeness.
- Progress and cancellation belong to the job. Run one analysis at a time per workspace, ignore stale messages and never publish a partial write as complete. Enforce [import limits](docs/PRD.md) during expansion. Benchmark before claiming a limit is safe.

## Trust boundaries

- Treat all imported files, config, Markdown, comments, archives and coverage as untrusted data. Never execute, install from, dynamically import or evaluate analyzed code, scripts or plugins. Reject unsafe paths, archives and URLs. Exclude credentials. Sanitize display and export. Execute tests only on project-owned or independently trusted evaluation material outside the analyzer.
- Keep local and private source, paths, symbols, graphs and questions on device. Memory by default. Ask before local persistence. Separate local erasure from deletion of approved cloud metadata. Verify session, ownership, origin, size and schema on the server. Avoid sensitive logs, telemetry, public links and third-party asset requests containing workspace data.
- The assistant is local. No revision currently qualifies for live AI. Zero automatic calls. For a permitted audience only, require login, a server-approved public revision, reviewed non-sensitive excerpts and one explicit submission. Verify snippet IDs server-side. Never trust a client visibility claim. Never give model tools or credentials.
- Server-only keys, atomic per-user and shared budgets, unique request IDs, bounded tokens, no automatic retries or paid upgrades. Apply [API rules](docs/API.md), validate citations, show local evidence on failure. Keep answer caches user-scoped. Never present predicted impact as guaranteed breakage.
- Never commit secrets, environment values, archives, private examples, user code, dependency directories or generated builds. Use focused `feat`, `fix`, `docs`, `refactor`, `test`, `perf` or `chore` messages. Avoid unrelated edits and destructive Git operations.

## Account and storage checks

Read [backend handoff](docs/BACKEND_HANDOFF.md) and [environment setup](docs/ENVIRONMENT_SETUP.md) before changing persistence. Keep the credential-free path. Run `npm run prisma:validate` and `npm run prisma:generate` after schema changes. Review new migration SQL. Exercise PostgreSQL changes only with disposable test data. Never point tests at configured service URLs. Keep the generated client out of Git. Distinguish isolated checks from live provider verification.

## Verification standard

From Phase 1 configure and use `npm run lint`, `npm run typecheck`, `npm run test` and `npm run build` where applicable. Run browser tests for interactive changes and a production worker smoke test for bundling changes. Follow the [test plan](docs/TESTING.md). Include negative cases, no-secret mode and privacy checks. Compare algorithms against hand-labeled cases. Never change expected values just to make tests pass.

For documentation-only work check local links, fenced examples, shared limits, contract names, phase ordering and fixture consistency. Report skipped or blocked checks honestly. A phase is complete only when its required outcomes have evidence, its documentation matches the result and any authorized deferrals are explicit.
