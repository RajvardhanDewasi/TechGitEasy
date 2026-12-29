# Phase 16E · Production experience audit

## Entry and repository identity

Analyze Repository opens import. Explore Architecture stays on the homepage. The [generator](../scripts/architecture.mjs) verifies 9 named import sites among 10 project files. Regenerate with `npm run architecture`, inspect the public JSON and run `npm run architecture -- --check`. The [graph](ARCHITECTURE.md#production-workspace-and-homepage) covers only these files. Its hypothetical rename demonstrates dependency reach, without predicting failures.

Guests start with GitHub and ZIP actions. Import also supports public pull requests. Dashboard counts and activity derive from the current catalog. Open a local snapshot to inspect it. Cloud metadata alone requires reimport. A refresh can resume a saved selection when the history entry, workspace scope and local snapshot match. Memory-only imports need another import after reload.

## Retired paths and retained data

The seeded repository, sample tools, canned chat, invitation, walkthrough, worker example, commands and demo filters were removed from production. Legacy repository views lead to repository selection and the sandbox leads to import. Obsolete preferences are ignored. No database migration, storage wipe or display-name filtering is required. An actual ZIP named PaperTrade remains usable.

[Historical fixtures](../tests/fixtures/legacy) provide parser, graph, report and provider test inputs. Legacy types and storage discriminators preserve compatibility. Mock approvals are test-only. Production has an [empty approval registry](../src/server/reviewed.ts). Only the retired PaperTrade revision previously qualified for Gemini. No imported content qualifies and credentials alone cannot enable generation. Use local symbol, dependency and source search.

## Local verification

- Typecheck, lint, format, snapshot drift check and production build passed. Vitest passed 117 checks in 29 files.
- All 42 production Chrome scenarios passed locally with generation disabled. Coverage includes the homepage graph and list, responsive themes, fresh guests, saved selection, legacy URLs, ZIP imports, navigation and report dialogs.
- An additional live GitHub import of sindresorhus/p-limit at a8a6fbec4e0e866d6d779b10889bb4f5567e70eb accepted 11 files and built 533 nodes and 626 relationships. The analyzer reported 391 unresolved sites. These are snapshot observations, not a completeness claim.
- Reviewed the generated snapshot and checked static assets for retired fixture labels and common key signatures. No matches. Pattern checks cannot prove absence of every possible secret.

Hosted OAuth, live database synchronization and provider calls were not exercised. Account tests use controlled sessions and an isolated database. The public deployment remains unchanged until an authorized release.
