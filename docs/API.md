# Proposed HTTP and worker contracts

Phase 0 design. These endpoints and messages are unimplemented. The credential-free workspace needs only same-origin static assets. There is **no HTTP endpoint for uploading source, archives, coverage or a graph**.

## HTTP conventions

Use HTTPS, same-origin requests and UTF-8 JSON. Validate path, params, content type, byte count during reading, schema, field lengths and unknown keys before processing. Reject cross-origin mutations and require the session framework's CSRF protections. Use secure HTTP-only cookies with appropriate SameSite settings. Resolve owner from the session. Never pass tokens or repository content in application URLs. No credentials in logs or error bodies.

For application routes propose 16 KiB maximum JSON requests and 64 KiB responses, paginated as needed. These transport bounds are separate from model token caps. Dates are ISO 8601 UTC. IDs are opaque, nonempty and capped at 128 characters unless specified. Digests are lowercase SHA-256 hex. Return `Cache-Control: no-store` for user data. The following shapes use `?` for optional fields and brackets for arrays.

| Method and path | Access and input | Success | Enforcement |
|---|---|---|---|
| GET/POST /api/auth/[...nextauth] | Optional provider-managed sign-in, callback, session and sign-out. OAuth callback receives provider code and state. | Redirect or minimal session including expiry, per stable adapter. | Fixed callback origins, state, CSRF, PKCE where supported. No tokens returned to application code in the browser. |
| GET /api/projects | Signed in. Optional opaque `cursor`, `limit` 1–50, default 20. | 200 `{items:[{id,label,createdAt,latestSummary}],nextCursor?}` | Scope by owner. Stable createdAt and ID ordering. Cursor cannot change owner. |
| POST /api/projects | Signed in. `{projectId?,label,summary,approved:true}` | 201 create or 200 update `{id,label,latestSummary}` | Verify explicit preview approval. Update only owned project. Upsert same digest. UI permits public summaries only. |
| DELETE /api/projects/:id | Signed in. Project ID in path, no body. | 204 empty | Owner-scoped transactional cascade across all project summaries. Show count before deletion. |
| DELETE /api/account | Signed in, fresh authentication. `{confirm:true}` | 204 empty | Confirm account-wide deletion. Revoke sessions and remove dependent data per [retention policy](DATABASE.md). |
| GET /api/usage | Signed in. No query. | 200 `{enabled,remainingDay,remainingMinute,resetAt,retryAt?}` | Return effective remaining app capacity, zero when unavailable. Never reveal another user's activity or secret configuration. |
| POST /api/github/resolve | Optional, public and rate-limited. `{owner,repo,ref?}` | 200 `{owner,repo,commitSha,treeSha,visibility:"public"}` | Fixed REST host, public metadata only, no private scopes, no arbitrary proxy or archive. |
| POST /api/assistant | Eligible signed-in user. Reviewed request below. | 200 `{requestId,answer,references,usage}` | Approved sample only. Unique request ID, server checks all limits and validates references. |

`summary` and `latestSummary` hold `{snapshotHash,fileCount,symbolCount,edgeCount}`. Require finite nonnegative integers, fileCount ≤ 500 and other counts within signed 32-bit range. Require a neutral trimmed label of 1–80 characters. Reject controls, path-like text, obvious secrets and arbitrary nested metadata. Inform the user that labels and digests leave the device. The route cannot establish provenance from counts. Treat summaries as unverified and never use them to grant AI access.

For public import parse only HTTPS github.com owner/repository URLs, optionally a trailing slash or .git suffix. Reject credentials, ports, query, fragments, encoded separators, traversal, unexpected hosts and extra segments. Validate owner and repository against a conservative character and length allowlist. Pass a separate bounded ref with permitted branch segments or commit ID. Reject controls, traversal and ambiguous encodings. Build requests from fixed templates, encode each parameter and reject off-host redirects. Confirm public visibility, resolve commit and tree once. The browser fetches public blobs by immutable identity directly, checks truncation and rate headers, and offers ZIP on exhaustion. Do not forward the sign-in token.

## Assistant request and response

Illustrative wire data for the proposed approved example. IDs would be assigned to the frozen sample manifest. These are contract examples, not service results.

```json
{
  "requestId": "00000000-0000-4000-8000-000000000001",
  "snapshotId": "papertrade-a",
  "snippetIds": ["S1", "S2"],
  "question": "Which service calls the portfolio calculation?",
  "approved": true
}
```

- Require a UUID, one allowlisted immutable snapshot, 1–12 distinct snippet IDs and a trimmed question of 1–2,000 characters. Limit to reviewed, non-sensitive sample questions. Block pasted code, credentials and personal information. Use curated question choices if free text cannot be safely constrained. A public flag, hash or GitHub login alone proves nothing about input eligibility.
- Locally show exact excerpt text, attribution, provider notice and current allowance **before** consent. Bind consent to that revision, question and ordered excerpt selection. On any change require another review. Require separate server-side eligibility, feature flag and origin checks. Reconstruct snippets from trusted data and reject unknown or stale IDs. No user-supplied snippet bodies.
- Server prompt distinguishes instructions from untrusted quoted material. No tools or automatic follow-ups. Require structured answer text and a list of supplied IDs. Validate nonempty references for factual answers and reject unknown IDs, invented links or oversized output. Allow an explicit insufficient-evidence response. Render sanitized plain text with local citation controls. Never equate citation validity with correctness.
- `usage` follows GET /api/usage. `references` is a unique array of approved IDs. The browser maps IDs to frozen ranges. Cache locally per user, snapshot, exact question, context hash, prompt version and model. Recheck eligibility and manifest version before display. Never share caches or send local history automatically.

## Budget and failure contract

These are conservative **application settings**. The selected project and model can impose lower or additional ceilings. Configure a dedicated unbilled project. Unknown eligibility, unverified limits, missing settings, unavailable storage or a zero allowance disables generation.

1. Check session, audience, origin, content and unique ID. Bound the complete prompt including system instructions, schema, question and excerpts to 8,000 input tokens. Cap output at 800 tokens including any applicable model overhead. Use a verified local upper bound or supported local tokenizer. If no safe bound exists, disable generation. Avoid a provider token-count round trip.
2. Apply two requests per rolling minute and five per day per user across models. Daily reset is midnight `America/Los_Angeles`. Cap shared daily calls at `floor(0.8 × verified provider daily requests)`, reserving at least 20%. Apply project and model RPM, TPM and other applicable limits. Reserve conservatively for all counted tokens. Respect stricter provider windows.
3. In one [database transaction](DATABASE.md) enforce unique (userId, requestId), lock budget rows, check and reserve before dispatch. Never rely on process memory in serverless functions. A duplicate returns 409 without another outbound attempt. Count attempted and uncertain sends. A crash leaves the reservation consumed.
4. Allow one bounded generation per confirmed submission, including optional prose generation. No automated retry, billing upgrade or model failover. On provider 429 record a shared cooldown, honor Retry-After and show the next allowed time. On all refusals preserve local search, graph and structural reports.

### Errors

Return a bounded JSON envelope with stable code, safe message, recovery and optional retry time. A 204 has no body. Provider details, stack traces, source snippets and credentials stay out of errors. Rate-limit public metadata and repeated invalid requests independently of AI budgets.

```json
{
  "error": {
    "code": "QUOTA_EXHAUSTED",
    "message": "No generation allowance remains in this window.",
    "recovery": "Use local evidence or wait for the next window."
  }
}
```

| HTTP | Example codes | Client action |
|---|---|---|
| 400 / 415 | INVALID_INPUT, INVALID_REF, UNSUPPORTED_MEDIA | Correct fields or format |
| 401 / 403 | SIGN_IN_REQUIRED, ORIGIN_DENIED, INELIGIBLE | Sign in if appropriate or stay local |
| 404 | NOT_FOUND | Same for absent and foreign objects. Check selection. |
| 409 | DUPLICATE_REQUEST, STALE_SAMPLE | Inspect existing status or refresh sample. No replay. |
| 413 / 422 | TOO_LARGE, CONTEXT_LIMIT, UNKNOWN_SNIPPET | Reduce selection or reload reviewed context |
| 429 | QUOTA_EXHAUSTED, UPSTREAM_RATE_LIMIT | Return Retry-After when known and use local fallback |
| 502 / 503 / 504 | INVALID_REFERENCES, SERVICE_DISABLED, DEPENDENCY_DOWN, TIMEOUT | Discard unsafe answer. Preserve local workspace. |

## Worker protocol version 1

Structured clones stay on device. Request envelope `{v:1,type,jobId,snapshotId,generation,payload}`. Replies echo all identifiers and carry one of the event types below. The controller assigns a unique job ID per command and a candidate snapshot ID before import. CANCEL targets the active job with the same identifiers. COMPARE uses the head as snapshotId and names baseId separately. Reject mismatched versions, unknown IDs, invalid paths or spans, stale generations and oversized page requests.

| Command | Payload | RESULT payload |
|---|---|---|
| IMPORT | Tagged sample ID, ZIP Blob or pinned public revision plus limits | Manifest digest, counts, skipped reasons and candidate handle |
| ANALYZE | Candidate handle, semantic or syntax mode, settings version and save choice | Ready handle, graph counts, mode, diagnostics summary |
| QUERY_SYMBOL | Text or ID, direction, relation filters, cursor and page size | Bounded matches, adjacent edges, evidence and cursor |
| READ_RANGE | fileId, start and exclusive end offsets | Source slice, line mapping and immutable file ID |
| TRACE_IMPACT | File or symbol seeds, depth and result caps, inference preference | Distances, predecessor edge IDs, tiers, warnings and partial flag |
| COMPARE | baseId, matching settings and caps | Changed, added, deleted and ambiguous symbols plus evidence by snapshot |
| IMPORT_COVERAGE | Local bounded manifest with run, revision, test paths and ranges | Validated matches, stale counts and rejection reasons |
| RANK_TESTS | Selection or comparison handle, optional run ID | Ordered test files, reasons and historical-only flags |
| EXPORT | Report kind, selection handle, format and redaction choice | Local Blob or bounded data chunks plus warnings |
| CANCEL | Active command identity | CANCELLED terminal event or controller-synthesized equivalent |

- **PROGRESS** carries stage, completed, total or null, and unit. Monotonic within stage. Throttle updates.
- **WARNING** carries code, sanitized local explanation, optional span and recoverability. A warning may precede success.
- **RESULT**, **ERROR** or **CANCELLED** ends a command exactly once from the controller's perspective. ERROR includes stage, code, recoverable and suggested action, e.g. UNSAFE_ARCHIVE, STORAGE_FULL or PARSER_LIMIT.
- A terminated worker cannot acknowledge. Mark cancelled locally, invalidate the generation, clean staging and ignore late replies. Never transfer ASTs or whole source maps to React. Use bounded view pages and issue fresh reads for other spans.
