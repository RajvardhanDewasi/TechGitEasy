# Data design and ownership

## Phase 4 additions

[Dexie v2](../src/storage/local.ts) preserves v1 and adds three tables. Imports use scope and repo as key, versions add snapshot, texts add path. The new rows store history, per-version diagnostics and tree, and accepted text respectively. Last-open and scoped secondary indexes support deletion and reopening. Read [identity and retention rules](REPOSITORY_INGESTION.md). Changes to the accepted manifest preserve earlier versions. Saved diagnostics can include sensitive filenames locally.

The [second migration](../prisma/migrations/20261224000000_pending_metrics/migration.sql) makes functionCount and dependencyCount nullable. No existing columns or rows are removed. Approved GitHub summaries use PUBLIC_GITHUB, the public URL plus commit for uniqueness, a reported commit tag, manifest SHA-256, file count and per-language counts. There is no AnalysisSummary for these rows. Existing fixture records still include metrics. No new live migration has been run.

## Implemented in Phase 3

The [Prisma schema](../prisma/schema.prisma), [reviewed migration](../prisma/migrations/20261223000000_foundation/migration.sql) and [IndexedDB service](../src/storage/local.ts) are the current contracts. Read [environment setup](ENVIRONMENT_SETUP.md) before connecting an account. Only the isolated PostgreSQL integration has been tested so far.

### Device data

Guest and authenticated copies live under separate `guest` and `user:<id>` keys in version 1 of TechGitEasy. Local keys provide application isolation. They provide no encryption against someone using browser developer tools or the same OS profile. Use separate browser profiles on shared computers. Theme, sidebar and validated editor/graph defaults are device-wide localStorage values. Demo activity and chat remain in memory. No automatic guest migration, upload or private project import.

| Store | Key after scope | Contents and indexes |
|---|---|---|
| repositories | repo | Label, creation and indexed last open time |
| snapshots | repo, revision | Analysis version, file count, cache flag |
| files | repo, revision, id | Text, language, test flag, order, unique scoped path |
| symbols | repo, revision, id | Kind, name, one-based lines, order, file index |
| edges | repo, revision, id | Relationship, line, reason, inference flag, source and target indexes |
| summaries | repo, revision | File, function, relationship, symbol and language counts |
| reports | repo, revision, id | Explicitly saved Markdown, title and version |
| history | repo, revision, id | Last access by revision, indexed time |
| coverage, answers | repo, revision, id | Reserved stores only. Answers have a scoped expiry index. |

All tables index scope. Child tables index scope plus repository, with a further revision index on leaf records. Reads validate shapes, versions and counts. The reviewed A and B dataset fits one all-or-nothing Dexie transaction. A failed insert aborts all writes. No ready row can be observed halfway through. Clear analysis removes summaries, symbols, edges, coverage and answers while retaining source, snapshots, reports and history. Forgetting a repository deletes all its scoped records. Clearing the local workspace clears all ten stores for the current partition. Downloaded files and cloud records stay separate.

Browser usage and quota are origin estimates. Counts are scoped database reads. A missing database after eviction can look like first use. Close other tabs on blocked upgrades. Save the sample again if the version changes. For future large imports, stage bounded batches under a fresh job ID, commit its ready pointer atomically, recover abandoned staging and include content, parser, settings and rules in cache identity. Increment Dexie versions without discarding existing saves. Keep half-open offsets and one-based lines.

### PostgreSQL

| Model | Constraints and purpose |
|---|---|
| User | Opaque primary key, login, name, nullable unique email, emailVerified, avatar and timestamps |
| Account | Provider plus stable provider ID identify a single account. One per user/provider. No access or refresh token columns. |
| Session | Opaque primary key managed by Auth.js, user, created time and expiry. A session is a credential. |
| UserPreferences | User primary key, appearance, collapse, editor, graph, density and reduced-motion fields with timestamps |
| Repository | Owner, approved name, source, public key, optional URL/branch, timestamps and last open. Unique per owner and public key. Every row is metadata only. Local availability is computed independently on each browser. |
| RepositorySnapshot | Repository, SHA-256 of ordered bundled files, analysis version, counts, languages and recorded time. Unique per repository/digest/version. |
| AnalysisSummary | One per snapshot, symbol count, fixture status, nullable duration and creation time |
| AiUsage | Model, window start/seconds, requests and estimated tokens. Unique user windows plus a migration-only partial unique index for null-user application windows. |
| AiRequest | Unique request ID, user, status, model and creation time. No prompt or response field. |

Foreign keys cascade from users through repositories to snapshots and summaries. Deleting a user also removes identity, sessions, preferences, request records and user windows. Application windows are independent. Checks enforce bounded file counts, nonnegative metrics, digest format, label bounds, request states and positive window sizes. Only the reviewed PaperTrade key is writable. No source, unreviewed URLs, raw symbols, graphs, ASTs or chat are accepted by the API. New identity and account are one nested create. Creating a repository includes its first snapshot and summary atomically. Every operation resolves its owner on the server. No email login or verification-token model is required.

### Reserved usage infrastructure

Phase 10 serializes reservations with a PostgreSQL transaction advisory lock. AiRequest stores the unique request ID, user, model and attempt status. Each anonymous AiUsage reservation uses a project-prefixed request ID as its unique bucket label and a 60-second window. A separate cooldown marker holds the earliest next attempt. Daily and rolling counts use database time. Only disposable PGlite was exercised. Automatic retention cleanup is pending.

## Retention and deletion policy

These are proposed app defaults. Confirm provider backups, region and retention disclosures before enabling cloud writes.

| Data | Retain until | Erasure behavior |
|---|---|---|
| Unsaved local inputs | Close, replace or cancel | Release workers, handles and models. No application persistence. |
| Saved snapshots | User forgets or browser evicts | Remove associated files, symbols, nodes, edges, diagnostics, coverage, reports referencing either side, answers and any active pointers. Invalidate other tabs. |
| Local assistant history | Session end by default. If saved, at most 7 days | Purge on expiry, sign-out, revocation, snapshot removal or explicit clear. |
| Sessions and account | Session expiry or sign-out, account until removal | Revoke server sessions. Account removal cascades linked identity, projects, summaries and requests. |
| Approved summaries | Project or account deletion | Delete active rows immediately in the transaction. Do not erase device copies. Explain any provider backup delay separately. |
| Request IDs and budget windows | Proposed 48 hours after creation or window end respectively | Purge expired rows on bounded maintenance during authorized usage. Expired rows are logically inactive. Remove user-scoped counters on account deletion. Keep anonymous global reservations until expiry. |

**Forget local copy** and **Delete cloud summary** require separate confirmation. The latter acts on the selected cloud project and all its saved revisions. Show the affected count. Never claim deletion of downloaded reports, browser backups or third-party processing history. Reopening a cloud summary shows aggregate metadata only until the matching revision is imported locally.

## Local schema v3 · imported analysis

[Dexie](../src/storage/local.ts) adds three stores without rewriting v1 or v2. All are indexed by scope and scope plus repository for cleanup. The semantic key is scope, repo and snapshot. It holds the version index, manifest identity, counts and result except declarations and usages. Declarations append symbol ID to that key and index file, qualified name and kind. Usages append ordinal and index file and target. Child payloads preserve lexical scope separately from account keys. Both restore in original order. Each has a composite snapshot index.

One read-write transaction checks the saved version, replaces the two child sets in batches of 500 and writes the manifest. Abort or duplicate inserts roll back the replacement. Cache reads reject version, manifest or child-count mismatches. The controller checks IDs and spans against the active source. Reuse is whole-snapshot only. Local cache clearing preserves source. Deletion removes all child rows. Memory exploration skips semantic persistence. Records contain sensitive excerpts and remain unencrypted within the browser profile. No cloud schema or upload changes.

## IndexedDB v4 · local map preferences

The additive maps store uses [scope, repo, snapshot] with an additional unique [scope, token] index. A saved analysis stamps its local version with graphTime. A stale map write is rejected. Settings are validated on restore and include numeric display IDs, filters, node coordinates, orientation and viewport. Writes are debounced by 200 ms. Changing layout clears manual coordinates. Reanalysis invalidates saved positions and link targets. Local deletion and analysis cleanup include maps. Unsaved imports keep view state in memory. No Neon changes.

## IndexedDB v5 · editor sessions

The additive editors table uses [scope, repo, snapshot] and unique [scope, token]. Saved imports store ordered paths, pinned tabs, the active file and one-based cursor and pixel scroll coordinates. Writes check the manifest and debounce for 250 ms. A local #code fragment carries the opaque token, ordinal in sorted paths, line and column. It requires the same partition, browser and stored revision. Deleting the import or local workspace removes it. Clearing only analysis retains source positions. History, searches and selections are transient. Unsaved projects never write editor state. No server schema changes.

## IndexedDB v6 · impact cache

The additive impacts store is keyed by [scope, repo, key]. The versioned key includes both snapshot and manifest IDs, completion stamps, semantic and graph versions, analysis modes, depth and component or comparison selection. Display filters do not alter traversal. Up to 16 entries per head are retained. Reads check result shape and path continuity. Writes validate both stored manifest and graph stamps inside one transaction. Replacing either analysis deletes related reports. Analysis cleanup, repository removal and partition erasure include this cache. Memory-only projects skip these reads and writes. No server schema changes.

## IndexedDB v7

The chats store partitions optional history by scope, repository and snapshot. Unchecking persistence removes that history. Workspace erasure includes chats. Import deletion removes its conversations. Sample cache identity additionally includes the exact question, context digest, model and prompt version. No prompts or answers enter Prisma.

## IndexedDB v8

The documents store uses [scope, repo, snapshot] with a repository index. Explicit Save on device writes up to ten Markdown drafts with title, time and section order for an already saved snapshot. The transaction verifies manifest and analysis completion. Analysis clearing retains documents. Report clearing, repository deletion and workspace deletion remove the corresponding histories. Storage counts include document histories as groups. Raw project files, coverage uploads, diagrams and Gemini prompts are not copied into this store. No server schema change.

## Phase 14 · Workspace extensions

IndexedDB v9 adds reading keyed by scope, repository and snapshot. Only explicit progress saves write reviewed paths for an existing saved version. Empty progress deletes the row. Repository and full scope deletion include this store. No Prisma change.
