# Deployment and free-tier operating plan

> Phase 16E supersedes earlier fixture workflows. Use a real public import or local ZIP. Live Gemini generation has no eligible revision. Keep AI disabled. See the [current production audit](PRODUCTION_EXPERIENCE_AUDIT.md).

Planning review · 2026-12-23. **No deployment, provider account setup, keys, quotas or live usage were tested.** Recheck this evidence at adoption and before release. ₹0 is a target conditional on eligibility, actual traffic and staying inside current allowances.

## Phase 1 local production check

On 2026-12-23 the local Next.js 16.5.3 production build succeeded on Node 24.14.1 with no credentials. Playwright started `next start` and exercised the actual worker in Chrome. The [test guide](TESTING.md) gives the exact commands. Hosted preview and production deployment were explicitly excluded from this phase. Vercel asset paths and cloud limits remain unverified.

The [environment template](../.env.example) includes the local callback origin and empty secret placeholders. No integration is read or activated by Phase 1. Changing `AI_ENABLED` cannot enable a service. `.env*` is ignored except for `.env.example`. Keep all future secrets server-side and out of version control. No remote fonts or provider requests are required at runtime.

## Release profiles

| Profile | Required configuration | What should work |
|---|---|---|
| Public demonstration, default | None beyond static and Next.js hosting | Bundled PaperTrade, local ZIP, graph, source, comparison, test recommendations and reports as those phases ship. Public GitHub import when browser and quota allow. No sign-in, sync or remote AI required. |
| Optional accounts | Separate authorized database and identity configuration | GitHub login, owner-scoped approved summaries and deletion. Source stays local. |
| Restricted assistant | Accounts plus explicit service, audience, manifest and budget checks | One reviewed public example question at a time. Local evidence remains available if disabled. Never enable it for an unrestricted student audience by default. |

No permanent process, laptop, private package registry, background queue or paid fallback. The app must build and serve without optional environment variables. Check missing secrets only when enabling the associated capability. Avoid eager connections and build-time provider requests.

## Limits and mitigations

These are planning snapshots from public documentation. Provider dashboards, project entitlements and updated terms determine actual access.

| Service | Published constraint | Design response |
|---|---|---|
| Vercel Hobby | [Terms, section 4](https://vercel.com/legal/terms) restrict Hobby to personal or non-commercial use. [Plan documentation](https://vercel.com/docs/plans/hobby) lists 100 GB Fast Data Transfer, 4 active CPU hours and 1,000,000 function invocations in included usage. Limits can suspend a feature. | Keep this deployment personal and academic. Monitor CPU, transfer, build frequency, memory and requests. Defer compiler, editor and layout chunks. Review hosting data-use settings before publishing. |
| Vercel Functions | [Function limits](https://vercel.com/docs/functions/limitations) list a 4.5 MB default request limit. | The 25 MB ZIP ceiling already exceeds this. No archive route, including on a higher-limit runtime. Keep APIs small and time-bounded. |
| Neon Free | [Pricing](https://neon.com/pricing) lists 100 CU-hours monthly per project, 1 GB storage and 5 GB egress per project at review. Review [terms](https://neon.com/platform-terms) and actual plan before activation. | Only identity, approved counts and usage records. Use pooling and idle scale-down where available. Avoid polling and keepalive traffic. Recheck branch limits and storage before previews. |
| GitHub public REST | [Unauthenticated REST allowance](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api) is typically 60 requests per IP per hour. [CORS](https://docs.github.com/en/rest/using-the-rest-api/using-cors-and-jsonp-to-make-cross-origin-requests) supports browser REST. [Recursive trees](https://docs.github.com/en/rest/git/trees) can truncate at 100,000 entries or 7 MB. | Even 60 distinct blobs plus metadata can exceed the allowance. Inspect headers, deduplicate by blob ID, preflight remaining requests and stop on truncation. Offer ZIP. Respect [API terms](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service) and repository rights. |
| Gemini | [Prices](https://ai.google.dev/gemini-api/docs/pricing) vary by model and feature. [Rate limits](https://ai.google.dev/gemini-api/docs/rate-limits) apply by project and daily resets follow Pacific time. | Verify a free text model and actual [project limits](https://aistudio.google.com/rate-limit) immediately before enabling. Use an isolated unbilled project. Do not assume any specific daily allowance. |

### Gemini eligibility is a release gate

[Google's terms](https://ai.google.dev/gemini-api/terms) require an adult user and exclude applications aimed at or likely to be used by under-18s. The stated use is developer professional or business use. An academic demonstration does not establish eligibility. Check [available regions](https://ai.google.dev/gemini-api/docs/available-regions). Serving users in the EEA, UK or Switzerland requires paid services under the reviewed terms, so exclude such use from this free plan. Unpaid content and responses may be used for product improvement and reviewed by people. Never send personal, confidential, private or sensitive information.

Keep the general demo disconnected from Gemini. Consider a separately restricted, eligible developer evaluation only after confirming the audience, permitted purpose, region, content rights and privacy notice. Login or a checkbox alone is insufficient. If unresolved, run local retrieval and controlled provider doubles, and label live evaluation unavailable. Do not purchase access.

## Phase 3 environment and deployment boundary

Follow the [Windows setup guide](ENVIRONMENT_SETUP.md). In Phase 3 the pooled URL, fixed origin, secret and GitHub pair together enable accounts. Only a deliberate release task runs `npm run db:deploy` with the direct connection. Keep `npm run db:check` separate from the public health endpoint. The current generated client is installed through postinstall. Use a fresh build environment with dev dependencies. The AI settings below describe future proposals. Do not use `NEXT_PUBLIC_` for secrets. Keep local values in ignored environment files and scope hosted secrets separately for each authorized environment.

| Names | Purpose and default |
|---|---|
| `NEXTAUTH_URL` | Stable Auth.js v4 canonical origin for redirects and mutations. HTTPS outside local development. |
| `DATABASE_URL`, `DIRECT_URL` | Pooled TLS URL for runtime. Direct URL only in controlled migration environment if required. |
| `AUTH_SECRET`, `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET` | Server session and GitHub OAuth configuration. No personal access token for browsing public code. |
| `AI_ENABLED`, `GEMINI_API_KEY`, `GEMINI_MODEL` | Off by default. Server-only key and explicitly reviewed model. |
| `AI_APPROVED_MANIFEST`, `AI_AUDIENCE_POLICY` | Reviewed server-side sample manifest version and restricted access policy. No arbitrary remote manifest URL. |
| `AI_USER_DAILY`, `AI_USER_RPM`, `AI_MAX_INPUT_TOKENS`, `AI_MAX_OUTPUT_TOKENS` | Application ceilings 5, 2, 8,000 and 800 respectively. Only reduce when required. |
| `AI_PROVIDER_RPD`, `AI_PROVIDER_RPM`, `AI_PROVIDER_TPM`, `AI_PROVIDER_LIMITS` | Actual verified project and model limits including extra windows. Reject absent, invalid or stale verification. Cap requests at 80% of the verified daily allowance, rounded down, to reserve at least 20%. Honor all tighter ceilings. |

## Future configuration sequence

1. **Local first.** In Phase 1 verify npm lockfile, clean install, strict checks and production worker loading on Windows. Align Node 24.x in the project and [Vercel runtime](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions). Validate local production mode with optional configuration absent. A Phase 1 Vercel preview is desirable for asset paths and requires explicit publishing authorization. If unavailable, record the pending hosted check.
2. **Authorized preview.** Import only the reviewed project repository using the Next.js preset. Keep preview isolated from production databases, callbacks, keys and quotas. Disable unneeded integration routes. Check HTTPS, worker scripts, same-origin lazy chunks and content security policy. Permit only required connections. Block unexpected external scripts and source-bearing telemetry.
3. **Optional Neon.** Select an eligible free region and least-privilege database role. Configure pooled connections following [Prisma's Neon guidance](https://www.prisma.io/docs/orm/overview/databases/neon). Verify the specific driver supports transactions. Generate client during builds when needed. Apply reviewed migrations once through a controlled release step, never during request handling or arbitrary preview builds. Test two accounts, retention and rollback with disposable approved metadata.
4. **Optional OAuth.** Register an authorized [GitHub OAuth application](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app) for the intended origin. Use separate development and production registrations. Expected [Auth.js GitHub callback](https://authjs.dev/getting-started/providers/github) is `https://<trusted-host>/api/auth/callback/github`. Validate redirect allowlist, state, cookie security and minimal identity scopes. Never request private repository access for login.
5. **Optional AI.** Confirm eligibility above, no billing, a supported token bound, model selection, data rights and quota verification date. Enable only after denial, concurrency, backoff and no-source-transfer checks. [Full contract](API.md)
6. **Release.** Obtain explicit authorization before production publication. Promote only a verified revision. Record commit, deployment ID, plan review, environment flags, migration status and smoke results without sensitive values.

## Verification and cost monitoring

- In a clean second-device browser, with the developer laptop off, open sample → source line → comparison → test reasons → export. Check direct refresh, worker/editing assets, local-only ZIP, cancellation, denied storage, deletion and absent keys.
- Inspect network bodies and logs with benign sentinels. Confirm no local source transfer. Test fallback when GitHub is exhausted, sessions expire, Neon is unavailable or AI is disabled. For approved restricted deployments check one allowed call, a local cache hit, rate denial and invalid citations using controlled cases.
- Record dashboard usage before and after a pilot. Estimate monthly transfer as cold visits × measured asset bytes plus API responses and refresh traffic. Estimate CPU from observed invocation count × measured mean active CPU time. Monitor Neon CU-hours, storage, egress and Gemini request/token counters separately. No traffic estimate is a measured result.
- Review weekly during demonstrations and before large reviews. At a proposed 70% utilization investigate growth. At 85% disable optional traffic where possible. The stricter AI reserve always wins. Never add billing or auto-upgrade. If hosting is suspended the public site may be unavailable.
- On a regression disable affected flags, revoke exposed secrets, restore the last verified compatible release with authorization and verify migration compatibility before rollback. Retest local-only behavior and document the incident.

## Phase 15 · Verification

Rechecked [Vercel Hobby](https://vercel.com/docs/plans/hobby) at 4 active CPU hours and 100 GB transfer, and [Neon Free](https://neon.com/docs/introduction/plans) at 100 CU-hours, 1 GB PostgreSQL storage and 5 GB egress per project. Neon caps free PostgreSQL storage across projects at 20 GB. [Gemini pricing](https://aistudio.google.com/docs/pricing) lists a free tier for gemini-3.5-flash-lite. [Project limits](https://aistudio.google.com/docs/rate-limits) vary. [Terms](https://ai.google.dev/gemini-api/terms) restrict sensitive submissions and describe unpaid data use. These are published allowances, not checks of account eligibility or balances. See [release gates](PRODUCTION_READINESS.md).

## Phase 16A · Local preview rehearsal

See [project settings, first deployment restriction and rollback](VERCEL_SETUP.md). Node 24.14.1, Next 16.5.3 and Prisma 7.10.1 passed a clean npm ci and production build from tracked files without .env, hosted variables or application credentials. AI_ENABLED was false. Postinstall generated Prisma Client. No database was contacted by the guest application. Ten production Chrome cases exercised guest fallback, ZIP, cancellation, source navigation, Monaco, graph, IndexedDB and simulated account states.

Each of 11 Node API entrypoints plus its unique Next output trace files measured 1,810,230 to 7,948,919 bytes uncompressed. All app traces combined were 10,281,585 bytes after path deduplication. These estimates exclude Vercel platform packaging. [Function limits](https://vercel.com/docs/functions/limitations) list 250 MB uncompressed, 2 GB Hobby memory and 300 seconds with Fluid Compute. Browser analysis avoids server upload and function timeout exposure. The 500-file source cap and 300 visible graph nodes do not guarantee sufficient client memory.

Only the app version is now inlined. Scanning 125 clean client JavaScript chunks found no DATABASE_URL, DIRECT_URL, AUTH_GITHUB_SECRET, GEMINI_API_KEY, AI_ALLOWED_USERS, @prisma/adapter-pg or @google/genai markers. This is a targeted bundle check. Prisma and Gemini remain in server modules. Local Neon endpoints had pooled runtime and direct migration host patterns with TLS, checked without opening a connection. Both localhost and synthetic HTTPS callback construction passed against disposable data. Hosted OAuth, Neon status, actual package sizes, device capacity and provider quotas remain unverified.
