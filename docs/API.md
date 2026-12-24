# HTTP and worker contracts

## Phase 4 extension

The same authenticated POST `/api/repositories` now accepts a second strict body. `{approved:true,name,url,commit,hash,fileCount,languages}` includes a neutral label, canonical public GitHub URL, 40-hex commit, 64-hex accepted manifest, integer count 1–500 and allowlisted language counts summing to that total. Public visibility is checked during browser preview. The server stores only user-reported metadata and does not treat it as proof of public access or eligibility for AI. No arbitrary fetching or ZIP endpoint. Duplicate owner, URL and commit return 409. Listings include PUBLIC_GITHUB records with nullable semantic metrics. Cloud deletion leaves device snapshots intact. Only SAMPLE records support the A/B child creation endpoint.

[Worker messages](../src/ingestion/messages.ts) cover import, cancel, progress, result and literal search. See [handoff](ANALYSIS_ENGINE_HANDOFF.md) for consumers. Older proposed resolve endpoints are unnecessary for this version.

## Phase 3 routes

All handlers in [src/app/api](../src/app/api) use Node.js. There is no upload endpoint. HTTPS in hosting, canonical same origin and UTF-8 JSON for application routes. Responses are private and no-store. The public health check reports process liveness only. The optional session probe is safe without provider settings. No API requires a client-supplied owner to select a record.

Application mutations require the exact configured Origin and an `X-Workspace` header matching the signed-in user's opaque ID from `GET /api/session`. This comparison rejects stale tabs. The server independently resolves the database session cookie and ownership and denies cross-site mutations. Auth.js endpoints use their own CSRF cookies and form token. Authorization accepts only the GitHub provider and a fixed workspace destination. OAuth state and PKCE protect callbacks.

| Method and route | Input | Success |
|---|---|---|
| GET /api/health | Public | 200 `{status:"ok"}` |
| GET /api/session | Public session probe | 200 state unavailable, guest, expired, error or authenticated. Only authenticated includes user profile, ISO expiry and fresh flag. |
| GET, POST /api/auth/[...nextauth] | Auth.js CSRF, provider discovery, session, callback/github, errors, signin/github and signout | Framework responses with minimal session, no OAuth tokens. POST form only with trusted origin. |
| GET /api/profile | Authenticated | 200 session profile with nullable preferences |
| PATCH /api/profile/preferences | Complete validated preferences object | 200 `{preferences}`. Last explicit save wins. |
| DELETE /api/account | `{confirm:true}` within ten minutes of session creation | 204. Cascade account records and expire the cookie. |
| GET /api/repositories | Optional limit and offset | 200 page of owned metadata including summaries |
| POST /api/repositories | `{name,revision,approved:true}` | 201 PaperTrade metadata with the first summary |
| GET /api/repositories/[id] | Owned ID | 200 metadata and summaries |
| PATCH /api/repositories/[id] | `{name,approved:true}` or `{open:true}` | 200 updated label or server last-open time |
| DELETE /api/repositories/[id] | No body | 204, cascading saved summaries. No browser erasure. |
| GET /api/repositories/[id]/snapshots | Optional limit and offset | 200 owned snapshot page |
| POST /api/repositories/[id]/snapshots | `{revision,approved:true}` | 201 updated repository with new summary |
| GET /api/usage | Authenticated | 200 `{enabled:false,remainingDay:0,remainingMinute:0}`. No model call. |

All routes after authentication in this table require a live database session. Identifiers are limited to 128 ASCII letters, digits, hyphens or underscores. List responses use `{items,nextOffset}` with limit 1–50 (default 20), offset 0–99999 (default 0), descending creation/analysis time and ID. The current single public fixture permits at most one repository and two active revisions per owner. Server calculates the digest and metrics for A or B. Counts describe hand-authored evidence. Labels accept 1–80 trimmed letters, digits, spaces, parentheses and hyphens starting with a letter or digit, with path, control and common secret checks. Never put confidential information in a label. The [shared schemas](../src/lib/metadata.ts) specify editor, layout, theme and boolean settings. No unknown input properties.

Application JSON bodies are limited to 16 KiB while streaming. Response ceiling is 64 KiB. Dates are ISO UTC. Empty deletes use 204. Errors use `{error:{code}}`. Invalid fields, encoding, duplicate query keys or syntax give 400, missing or changed sessions 401, invalid origin or freshness 403, missing or foreign records 404, unsupported methods 405, duplicates 409, oversized bodies 413, unsupported content types 415 and disabled or unreachable account services 503. Only fixed event categories and resource names are logged by application handlers. Auth.js handles protocol redirects and cookie responses separately.

## Future proposals

`POST /api/github/resolve` and `POST /api/assistant` are unimplemented. The following requirements apply only after their separate authorizations.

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
