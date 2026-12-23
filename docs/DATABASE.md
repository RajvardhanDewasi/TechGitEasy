# Data design and ownership

**Design proposal only.** No database, schema file, migration or credentials exist. The device can run the full analysis without PostgreSQL. Account storage is limited to identity, explicitly approved summaries and budget enforcement.

## Local boundary · IndexedDB

Use one versioned origin database with workspace partitions. A memory-only workspace uses the same logical keys without writing repository data to disk through the app. Explicit **Save local copy** authorizes the source and associated indexes. Explain that another person using the same browser profile may see local saves. A login does not encrypt local storage.

Composite keys below are ordered. Every snapshot-scoped record must refer to a ready or currently staged parent. IndexedDB requires application-managed references and cascades.

| Store | Primary key | Value and secondary indexes |
|---|---|---|
| workspaces | workspaceId | Local repositoryKey, label, createdAt, lastOpenedAt. Index lastOpenedAt. |
| snapshots | id | workspaceId, importId, commitOrHash, manifestHash, parserVersion, rulesVersion, settingsHash, mode, status, createdAt. Index [workspaceId, createdAt] and matching cache tuple. |
| files | [snapshotId, path] | fileId unique, contentHash, language, text for accepted files, line starts, skipReason when safe. No excluded bytes. Index snapshotId. |
| symbols | [snapshotId, id] | fileId, qualifiedName, scope, kind, signature, start, end, lines. Index [snapshotId, qualifiedName] and [snapshotId, fileId]. |
| nodes | [snapshotId, id] | Kind plus reference to file, symbol or local synthetic descriptor for directories, packages, routes and models. Index [snapshotId, kind]. |
| edges | [snapshotId, edgeId] | fromId, toId, relation, evidenceClass, fileId, span, rule and flags. Index [snapshotId, fromId] and [snapshotId, toId]. Edge identity includes site. |
| diagnostics | [snapshotId, diagnosticId] | Local file, span, reason, stage, unresolved target text. Index [snapshotId, stage]. |
| coverage | [snapshotId, runId, testPath, sourcePath] | Verified version, runner, recordedAt, sorted coveredRanges. Index [snapshotId, sourcePath]. Keep unmatched data quarantined or discard. |
| reports | reportId | workspaceId, baseId if comparing, headId, changedIds, evidence paths, warnings, analysisVersion. Index baseId and headId separately. |
| answers | [userScope, cacheKey] | Approved sample snapshotId, local conversationId, answer, cited IDs, expiry. Index snapshotId, userScope and expiry. Persist only when explicitly enabled. |
| preferences | scope | Theme, reduced motion and panel sizes. No secrets, prompts or imported names. |

IDs are immutable within a snapshot. Use half-open UTF-16 offsets into unchanged decoded text. A local cache lookup includes repositoryKey, commit or manifest, manifestHash, parser, rules, settings and mode. Reject stale reports and coverage when identity is uncertain. Derive answer keys from the exact question, context hash, revision, prompt version and model within the user's scope. Keep temporary search indexes and compiler trees in memory.

**Publish safely.** Assign a fresh staging ID. Validate references and write bounded batches. Commit the ready marker and active pointer together after successful analysis. Show only ready records. Cancel invalidates the ID. Reclaim orphaned staging on startup. A failed quota write must preserve the last complete snapshot. Version stores incrementally. Rebuild derived data from saved input when compatible, otherwise request reimport. Test blocked upgrades across tabs.

## Cloud boundary · Neon PostgreSQL

```mermaid
erDiagram
    User ||--o{ Account : links
    User ||--o{ Session : starts
    User ||--o{ Project : owns
    Project ||--o{ Summary : contains
    User ||--o{ AiRequest : submits
    User {
        string id PK
        string email UK
    }
    Account {
        string provider PK
        string providerAccountId PK
        string userId FK
    }
    Session {
        string sessionToken PK
        string userId FK
        datetime expires
    }
    Project {
        string id PK
        string ownerId FK
        string userApprovedLabel
    }
    Summary {
        string projectId PK, FK
        string snapshotHash PK
        int fileCount
        int symbolCount
        int edgeCount
    }
    AiRequest {
        string userId PK, FK
        string requestId PK
        string state
    }
    UsageWindow {
        string scope PK
        string model PK
        datetime windowStart PK
        string counterType PK
        int used
    }
```

Usage counters are independent of session lifetimes. A scope is an opaque user budget key or a dedicated provider project identifier. Shared rows have no user FK. Never accept a scope or owner from a client. One summary per project and digest keeps repeated saves small. Counts are explicit columns to avoid arbitrary payloads. No repository URL, raw text, paths, symbols, graph, coverage, provider response or conversation in these tables. Treat a label and digest as potentially identifying and preview both before sync. Local/private workspaces have no cloud sync.

### Proposed Prisma models

Illustrative relational model for review in Phase 3. Reconcile the identity fields, provider account ID and session token handling with the chosen stable adapter before migration. Keep provider tokens transient where possible. If an adapter requires stored credentials, review minimal fields, encryption, expiry and revocation before enabling it. GitHub-only OAuth with database sessions needs no email magic-link table in this proposal.

```prisma
model User {
  id            String      @id @default(cuid())
  name          String?
  email         String?     @unique
  emailVerified DateTime?
  image         String?
  accounts      Account[]
  sessions      Session[]
  projects      Project[]
  requests      AiRequest[]
}

model Account {
  provider          String
  providerAccountId String
  type              String
  userId            String
  user              User   @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@id([provider, providerAccountId])
  @@index([userId])
}

model Session {
  sessionToken String   @id
  userId       String
  expires      DateTime @db.Timestamptz(3)
  user         User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([expires])
}

model Project {
  id                String    @id @default(cuid())
  ownerId           String
  userApprovedLabel String    @db.VarChar(80)
  createdAt         DateTime  @default(now()) @db.Timestamptz(3)
  owner             User      @relation(fields: [ownerId], references: [id], onDelete: Cascade)
  summaries         Summary[]

  @@index([ownerId, createdAt, id])
}

model Summary {
  projectId    String
  snapshotHash String   @db.Char(64)
  fileCount    Int
  symbolCount  Int
  edgeCount    Int
  createdAt    DateTime @default(now()) @db.Timestamptz(3)
  project      Project  @relation(fields: [projectId], references: [id], onDelete: Cascade)

  @@id([projectId, snapshotHash])
  @@index([projectId, createdAt])
}

model AiRequest {
  userId    String
  requestId String   @db.Uuid
  model     String
  state     String
  createdAt DateTime @default(now()) @db.Timestamptz(3)
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@id([userId, requestId])
  @@index([createdAt])
  @@index([userId, createdAt])
  @@index([model, createdAt])
}

model UsageWindow {
  scope       String
  model       String
  windowStart DateTime @db.Timestamptz(3)
  counterType String
  used        Int      @default(0)

  @@id([scope, model, windowStart, counterType])
  @@index([windowStart])
}
```

### Integrity and concurrent budgets

- Implement migration checks for trimmed non-empty labels, lowercase 64-hex digests, nonnegative bounded counts and usage, valid counter types and request states. Explicitly reject unknown fields before persistence. Treat client summary counts as user-supplied metadata.
- Scope every project query, nested summary access and mutation by authenticated owner. Insert project and first summary together. For updates require a matching owner and upsert by the compound summary key. Delete project plus child summaries in one transaction. Return the same result for absent and foreign IDs.
- Store timestamps in UTC. Derive the daily start from midnight in `America/Los_Angeles`, including daylight-saving transitions. Use a shared model sentinel for application-wide/user-wide ceilings across model changes. Maintain project and model buckets as required by the verified plan.
- In a short transaction lock affected budget keys in deterministic order, using unique inserts to create missing rows. Reject duplicate user/request pairs. Check rolling minute limits with second buckets covering all seconds that overlap the last 60 seconds, conservatively including the boundary second. Validate daily counters and every applicable request and token bucket. Reserve upper bounds and insert `reserved` together or roll everything back. Do not hold a database connection during generation. See [API controls](API.md).
- Finalize as `succeeded`, `failed` or `unknown`. Count ambiguous dispatches conservatively. No automatic replay of expired in-flight attempts. An outage disables generation. Verify the selected Prisma driver supports the required transaction and locking behavior against PostgreSQL.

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
