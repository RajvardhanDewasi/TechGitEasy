# Backend handoff

## Phase 4 update

The [ingestion pipeline](REPOSITORY_INGESTION.md) and [consumer contract](ANALYSIS_ENGINE_HANDOFF.md) now implement browser imports. Apply the reviewed second migration via `npm run db:deploy` on an approved target before using GitHub cloud summaries. The read-only database check verifies table availability only. See [API](API.md) for the second request shape and [database](DATABASE.md) for Dexie v2. OAuth configuration remains unchanged. The Phase 3 restrictions below describe the earlier checkpoint.

## Phase 3 backend handoff

**Local implementation complete. Live GitHub and Neon verification pending.** No account, secret or database is necessary to use the sample. Begin with the [Windows setup guide](ENVIRONMENT_SETUP.md) for optional services, [test protocol](TESTING.md) for independent verification and [progress](PROGRESS.md) for the exact checks performed.

## Entry points

- [Application routes](../src/app/api) delegate to [session validation](../src/server/identity.ts), [API dispatch](../src/server/api.ts), [bounded transport](../src/server/http.ts) and [repository services](../src/server/repositories.ts). Code shared with the UI is limited to validated data contracts and the reviewed fixture. All Prisma imports stay on the server.
- [GitHub OAuth](../src/server/auth.ts) uses stable NextAuth v4 and an identity-only Prisma adapter. Request only `read:user`. Auth.js owns state, PKCE, CSRF validation, GitHub exchange and the opaque HTTP-only SameSite=Lax session cookie. HTTPS adds Secure. A sign-in refreshes the profile and returns to `/workspace`. Creating the user also creates its unique provider identity atomically. An absent public email stays null. Account linking across identities is rejected.
- [Database initialization](../src/server/db.ts) reuses a lazy PrismaPg pool with a maximum of three connections per warm process. `DATABASE_URL` is the runtime connection. [Prisma config](../prisma.config.ts) loads `DIRECT_URL` separately for CLI work. The explicit generated client is excluded from source control. The build never migrates or connects. See [schema](../prisma/schema.prisma) and [migration](../prisma/migrations/20261223000000_foundation/migration.sql).
- [Account state](../src/features/account.tsx) provides a guest-compatible bootstrap, account context, focus and expiry refresh, profile avatar, sign-in and sign-out. Changing identities unmounts scoped state and isolates in-flight catalog reads. Database sessions have seven-day expiry at creation. Deletion requires a session created less than ten minutes ago. The database time check applies even if an old page still shows the button.
- [Login](../src/app/login), [catalog](../src/features/workspace/catalog.tsx), [device controls](../src/features/workspace/device.tsx) and [profile controls](../src/features/workspace/profile.tsx) extend the established shell. Tool routes still refer only to public sample IDs. Opening a saved revision inspects the actual IndexedDB files. The link to the bundled tools is offered only for matching files. Cleared analysis stays cleared on disk.

## Data ownership

| Data | When written | Removal |
|---|---|---|
| Bundled PaperTrade | Part of the application build | Read-only |
| Browser interface preferences | Theme, sidebar, editor, graph, density and motion edits | Confirm reset in Settings. Browser-wide across identities. |
| Guest or signed-in local copy | Explicit save of A and B. Each open updates last access. Reports require another save action. | Confirm analysis cleanup, report cleanup, selected copy deletion or current partition erasure. |
| User, Account, Session | Authorized GitHub login | Sign-out revokes the current session. Account deletion cascades all linked cloud records. |
| UserPreferences | Explicit save to account | Replaced as a single validated object. Restore copies that object to the browser. Device values otherwise win. |
| Repository, RepositorySnapshot, AnalysisSummary | Approve label and A, then optionally B. The server computes summary metrics and ordered-file digest. | Delete the cloud entry and its summaries or delete the account. |
| AiUsage, AiRequest | No active writer | Reserved for later atomic limits and idempotency. |

A database row never establishes file availability on a device. A cloud-only entry shows a reimport notice. A local copy and cloud entry can have different labels. No guest association or source transfer happens during login. Account deletion leaves local records intact but removes access through the former account. Clear them first if desired. A browser profile can expose all IndexedDB data through developer tools. Use separate profiles on shared devices. Downloaded files need separate cleanup.

[Dexie storage](../src/storage/local.ts) uses compound scope keys and one transaction for the small sample. `localWorkspace(scope)` exposes list, get, create, update, snapshot and file reads, report save/list, delete, scoped cleanup and storage estimates. The snapshot read includes symbols and links. Creation writes snapshots, files, symbols, edges and summary records together. This prevents an individual child failure from publishing a partial result. History, future coverage and future answer caches are indexed separately. See [database reference](DATABASE.md).

## API map

| Routes | Usage |
|---|---|
| GET `/api/health`, `/api/session` | Liveness and account discovery |
| GET/POST `/api/auth/[...nextauth]` | Framework protocol with allowed actions, bounded form and fixed callback |
| GET `/api/profile`, PATCH `/api/profile/preferences`, DELETE `/api/account` | Profile, explicit preference overwrite and confirmed account removal |
| GET/POST `/api/repositories` | List owned records or create approved sample metadata |
| GET/PATCH/DELETE `/api/repositories/[id]` | Read, rename, mark opened or delete one owned entry |
| GET/POST `/api/repositories/[id]/snapshots` | List owned summaries or add an approved revision |
| GET `/api/usage` | Disabled state and zero allowances |

Use the [HTTP contract](API.md) for headers, status codes and validation. The browser [cloud helper](../src/features/workspace/cloud.ts) includes the current account ID as a stale-tab check. The cookie-derived identity determines all database ownership. Foreign IDs and absent IDs yield the same response. Application bodies are limited to 16 KiB and responses to 64 KiB. Development request logging is suppressed. Check hosting access logs separately before deployment.

## Verification and next boundary

`npm run test:migration` verifies Prisma CLI deploy and status and the nine-table connectivity check in a disposable loopback PGlite database. Integration tests separately verify Prisma queries, checks, cascades and two-account isolation. Local Auth.js tests verify CSRF and the GitHub authorization URL, session and logout with a test request context. Browser tests use intercepted responses for signed-in UI. The live authorization exchange, hosted cookies, Neon TLS, pooling, retention and live account lifecycle remain pending. No Gemini use, repository retrieval, ZIP expansion or production parser exists.

### Phase 4 integration after separate authorization

1. Keep the guest workflow independent of accounts. Introduce worker-owned, cancellable import jobs. Enforce [limits](PRD.md) during expansion, use inert data and reject unsafe paths, content and credentials.
2. Add a versioned local manifest for real immutable revisions and explicit source availability. Replace A/B-only assumptions in the local service and inspector. Stage bounded batches and atomically promote a ready revision. Never overwrite the previous ready snapshot on failure.
3. Map verified results into the catalog with opaque local keys. Keep private paths, questions, filenames and symbols out of URLs, logs, server components and cloud payloads. Keep the current metadata endpoint restricted to the bundled sample until separately reviewed.
4. Verify cancellation, quota, eviction, stale versions, cross-tab cleanup, source mismatch and memory bounds before supporting untrusted projects. The sample transaction and tests establish no production size guarantee.

Phase 4 has not started.
