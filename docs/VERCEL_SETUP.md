# TechGitEasy · Controlled Vercel preview

**Phase 16A prepares a guest build only. No deployment has been authorized.** Vercel treats the [first deployment](https://vercel.com/docs/deployments/environments#first-deployment) in a project with no deployment records as Production, even with an explicit Preview target. It uses Production variables. Deleting every deployment restores this behavior. Do not click Deploy in a new import for a preview-only authorization. Use an approved project with an existing deployment record, or obtain separate approval for a credential-free initial Production deployment first. An existing failed or cancelled record also counts.

## Import settings

| Setting | Value |
|---|---|
| Scope and plan | Personal Hobby, academic non-commercial use |
| Project name | techgiteasy if available |
| Framework preset | Next.js |
| Root directory | ./ (repository root containing package-lock.json) |
| Node.js | 24.x, matching engines.node |
| Package manager and install | npm, `npm ci` with development dependencies and lifecycle scripts enabled |
| Build | `npm run build` |
| Output directory | Next.js preset default, override off |
| Development command | `npm run dev` |
| Production branch | main. A push to this branch can publish Production. |
| Preview | A separate non-production branch on an established project, after explicit authorization |
| Functions | Node.js, default Fluid Compute settings. No Edge override, custom rewrites, static export or vercel.json. |
| Deployment protection | Enable Vercel Authentication with Standard Protection and verify preview access in a signed-out browser. Avoid paid password protection. |

Check [Git ownership restrictions](https://vercel.com/docs/git), especially for private organization repositories on Hobby. Check [Hobby terms](https://vercel.com/legal/terms), [allowances](https://vercel.com/docs/plans/hobby), [Node versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions) and [protection](https://vercel.com/docs/deployment-protection/methods-to-protect-deployments/vercel-authentication) before linking. No automatic paid fallback. A Git connection can trigger builds, so establish publication authority first.

## Environment inventory

The initial guest configuration needs **no secrets**. Set AI_ENABLED=false explicitly in Preview and Production. Leave all other application variables unset for the guest run. Check inherited team and integration settings too. Do not copy local .env into Vercel. Only .env.example is tracked.

| Names | Development | Preview | Production |
|---|---|---|---|
| AI_ENABLED | false | false | false unless approved |
| DATABASE_URL | Optional development pool | Omit initially. Isolated test pool only if separately approved | Production pool only when accounts approved |
| DIRECT_URL | Authorized migration shell only | Omit from Vercel | Omit from Vercel |
| NEXTAUTH_URL | http://localhost:3000 for accounts | Omit for changing URLs | Exact stable HTTPS origin for accounts |
| AUTH_SECRET, AUTH_GITHUB_ID, AUTH_GITHUB_SECRET | Local app only | Omit initially | Independent hosted credentials only |
| GEMINI_API_KEY, GEMINI_MODEL | Omit for guest | Omit | Optional dedicated unbilled project and gemini-3.5-flash-lite |
| AI_ELIGIBILITY_VERIFIED, AI_FREE_PROJECT_VERIFIED, AI_ALLOWED_USERS | Omit | Omit | Both flags true and approved comma-separated user IDs only after review |
| AI_USER_RPD, AI_USER_RPM | Omit | Omit | At most 5 and 2 respectively |
| AI_GLOBAL_RPD, AI_GLOBAL_RPM, AI_GLOBAL_TPM | Omit | Omit | Verified provider project allowances before reserve |

Never prefix secrets with NEXT_PUBLIC_. NEXT_PUBLIC_APP_VERSION is supplied at build time from package.json by next.config.ts. No dashboard entry is needed. Next manages NODE_ENV. PLAYWRIGHT_CHANNEL, E2E_PRODUCTION, E2E_PREVIEW and LIVE_GITHUB are local test switches. No GitHub access token is required for public imports. Changes to Vercel variables require a fresh deployment.

## Accounts and database gate

Use a different [GitHub OAuth app](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app) for each stable origin. Use the homepage as NEXTAUTH_URL without a path, query or trailing slash. Set the callback exactly as follows.

| Environment | Homepage example | Authorization callback |
|---|---|---|
| Local | http://localhost:3000 | http://localhost:3000/api/auth/callback/github |
| Stable test, if approved | https://test.example.org | https://test.example.org/api/auth/callback/github |
| Production | https://app.example.org | https://app.example.org/api/auth/callback/github |

Replace example hosts before use. Never derive credentials or callbacks from a per-commit alias. Use a unique strong AUTH_SECRET of at least 32 characters per environment. Verify provider redirects, PKCE, state, secure session cookies, refresh, sign-out and owner separation. Guest login must remain usable when settings are missing.

Use [Neon pooled connections](https://neon.com/docs/connect/connection-pooling) with TLS and the -pooler endpoint for DATABASE_URL. The server caches a Prisma adapter with at most three connections per instance. Use the matching direct endpoint without -pooler for DIRECT_URL. Check the intended branch and database independently. Keep production and test branches separate. Do not provision paid resources.

The [postinstall step](https://www.prisma.io/docs/orm/prisma-client/deployment/serverless/deploy-to-vercel) generates the client without connecting. Builds never migrate. In an authorized isolated shell without stray environment files, supply DIRECT_URL and DATABASE_URL for the selected target privately. Verify backups, review migration SQL and reconcile drift or failed migrations before applying anything. Run the first three commands for preflight. Pending migrations can cause status to return nonzero. Only after approval run the last three.

```powershell
npm run prisma:validate
npm run prisma:generate
npx prisma migrate status
npm run db:deploy
npx prisma migrate status
npm run db:check
```

Expected migrations are 20261223000000_foundation and 20261224000000_pending_metrics. Never use migrate dev, reset or db push against hosted data. No migration is needed for guest mode.

## Optional assistant gate

Follow [Gemini setup](GEMINI_SETUP.md) before enabling. Use approved sample excerpts, explicit consent and authenticated allowlisted users only. Server reservations use a transaction lock, duplicate request checks, 80% global caps and 8,800 reserved units per request. Missing or insufficient limits disable generation. The 800-token output ceiling, local search, citation checks and provider cooldown remain active safeguards. A configured limit cannot verify provider billing. Keep AI disabled without independent confirmation.

## Initial preview checklist

1. Confirm deployment history, scope, branch and authorization. Stop if the first deployment rule would select Production. Review [deployment limits](DEPLOYMENT.md) and confirm no service integrations inject secrets.
2. Verify the settings above, test locally with credentials absent, then only under separate permission deploy a non-production branch. Confirm Preview in the dashboard before sharing anything. Check access protection, build logs, function traces and transfer.
3. In a fresh browser verify /api/health returns ok, /api/session reports unavailable and login offers guest mode. Open the sample and import a small trusted ZIP. Check workers, Monaco, graph, cancellation, comparison and exports. Confirm no private paths or source leave the browser and no Gemini call occurs.
4. Reload a saved snapshot on the same origin and erase it. Test small and wide screens, console errors and blocked assets on a second device. IndexedDB is origin-specific. A new preview URL can appear empty.
5. Record the deployment identifier, environment and results privately. Do not promote or merge as part of preview testing.

## Rollback

Stop sharing the failing preview, revoke any links and return testers to the previous protected preview. Cancel an in-progress build if appropriate. Rebuild the known-good revision with the correct environment after approval. Disable optional integrations and rotate exposed secrets if necessary. For a separately authorized production incident, [Hobby rollback](https://vercel.com/docs/deployments/rollback-production-deployment) can select only the immediately preceding production deployment. Check schema compatibility before switching. Application rollback does not undo migrations, credentials or browser data. Use an approved forward database repair or reviewed restore plan. Repeat the guest checks and monitor errors and usage.

