# Backend integration reference

> Phase 16E supersedes earlier fixture workflows. Use a real public import or local ZIP. Live Gemini generation has no eligible revision. Keep AI disabled. See the [current production audit](PRODUCTION_EXPERIENCE_AUDIT.md).

See [environment setup](ENVIRONMENT_SETUP.md), [database ownership](DATABASE.md) and [API contracts](API.md) before changing persistence. Guest analysis requires no account or database.

## Entry points

- [Application routes](../src/app/api) delegate to [session validation](../src/server/identity.ts), [API dispatch](../src/server/api.ts), [bounded transport](../src/server/http.ts) and [repository services](../src/server/repositories.ts). Code shared with the UI is limited to validated data contracts and the reviewed fixture. All Prisma imports stay on the server.
- [GitHub OAuth](../src/server/auth.ts) uses stable NextAuth v4 and an identity-only Prisma adapter. Request only `read:user`. Auth.js owns state, PKCE, CSRF validation, GitHub exchange and the opaque HTTP-only SameSite=Lax session cookie. HTTPS adds Secure. A sign-in refreshes the profile and returns to `/workspace`. Creating the user also creates its unique provider identity atomically. An absent public email stays null. Account linking across identities is rejected.
- [Database initialization](../src/server/db.ts) reuses a lazy PrismaPg pool with a maximum of three connections per warm process. `DATABASE_URL` is the runtime connection. [Prisma config](../prisma.config.ts) loads `DIRECT_URL` separately for CLI work. The explicit generated client is excluded from source control. The build never migrates or connects. See [schema](../prisma/schema.prisma) and [migration](../prisma/migrations/20261223000000_foundation/migration.sql).
- [Account state](../src/features/account.tsx) provides a guest-compatible bootstrap, account context, focus and expiry refresh, profile avatar, sign-in and sign-out. Changing identities unmounts scoped state and isolates in-flight catalog reads. Database sessions have seven-day expiry at creation. Deletion requires a session created less than ten minutes ago. The database time check applies even if an old page still shows the button.
- [Login](../src/app/login), [catalog](../src/features/workspace/catalog.tsx), [device controls](../src/features/workspace/device.tsx) and [profile controls](../src/features/workspace/profile.tsx) extend the established shell. Tool routes still refer only to public sample IDs. Opening a saved revision inspects the actual IndexedDB files. Imported projects register their available tools with the sidebar and command palette. Cleared analysis stays cleared on disk.

## Data ownership

| Data | When written | Removal |
|---|---|---|
| Bundled PaperTrade | Part of the application build | Read-only |
| Browser interface preferences | Theme, sidebar, editor, graph, density and motion edits | Confirm reset in Settings. Browser-wide across identities. |
| Guest or signed-in local copy | Explicit save of sample or imported snapshots. Each open updates last access. Reports require another save action. | Confirm analysis cleanup, report cleanup, selected copy deletion or current partition erasure. |
| User, Account, Session | Authorized GitHub login | Sign-out revokes the current session. Account deletion cascades all linked cloud records. |
| UserPreferences | Explicit save to account | Replaced as a single validated object. Restore copies that object to the browser. Device values otherwise win. |
| Repository, RepositorySnapshot, AnalysisSummary | Approve label and A, then optionally B. The server computes summary metrics and ordered-file digest. | Delete the cloud entry and its summaries or delete the account. |
| AiUsage, AiRequest | Explicit approved AI requests | Quota reservations and deduplication. See [AI setup](GEMINI_SETUP.md). |

A database row never establishes file availability on a device. A cloud-only entry shows a reimport notice. A local copy and cloud entry can have different labels. No guest association or source transfer happens during login. Account deletion leaves local records intact but removes access through the former account. Clear them first if desired. A browser profile can expose all IndexedDB data through developer tools. Use separate profiles on shared devices. Downloaded files need separate cleanup.

[Dexie storage](../src/storage/local.ts) uses compound scope keys and one transaction for the small sample. `localWorkspace(scope)` exposes list, get, create, update, snapshot and file reads, report save/list, delete, scoped cleanup and storage estimates. The snapshot read includes symbols and links. Creation writes snapshots, files, symbols, edges and summary records together. This prevents an individual child failure from publishing a partial result. History and local answer caches are indexed separately. See [database reference](DATABASE.md).

See [integration tests](../tests/integration/backend.test.ts) for disposable database checks and [deployment instructions](VERCEL_SETUP.md) for hosted verification.
