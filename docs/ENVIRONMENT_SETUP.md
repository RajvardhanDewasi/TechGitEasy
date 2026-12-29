# Optional accounts on Windows 11

> Phase 16E supersedes earlier fixture workflows. Use a real public import or local ZIP. Live Gemini generation has no eligible revision. Keep AI disabled. See the [current production audit](PRODUCTION_EXPERIENCE_AUDIT.md).

The demo, bundled tools, report export and opt-in IndexedDB saves work with **no configuration**. This guide enables private account metadata only. Live verification needs your own authorized services. Do not send credentials in chat or screenshots.

## 1. Prepare the project

Install Node.js 24.x with npm. In PowerShell, open the directory containing package.json. Keep the lockfile.

~~~powershell
node --version
npm --version
npm ci
npm run prisma:validate
npm run prisma:generate
npm run dev
~~~

Visit [localhost](http://localhost:3000/login) and try **Continue as Guest**. Stop the development server with Ctrl+C before changing the environment. Generation also runs at install. It needs the CLI and schema, without any database connection.

## 2. Create an isolated Neon database

1. Sign in at [Neon](https://console.neon.tech/) and choose **New project** on the [Free plan](https://neon.com/pricing). Select a permitted nearby region. Review storage, compute, transfer, backups and retention. Stop if billing would be required.
2. Use a fresh development database or separate disposable development branch. Choose the intended branch, database and role in **Connect**. Keep the generated PostgreSQL URL intact, including percent encoding and TLS parameters. Never paste it into a status report.
3. With connection pooling enabled, copy the URL with the `-pooler` host into `DATABASE_URL`. Switch pooling off for `DIRECT_URL`. Both must target the same database. Keep the direct schema-owner role in a controlled migration environment. For hosting use a restricted runtime role with only required data privileges. Follow [Neon’s Prisma guide](https://neon.com/docs/guides/prisma).
4. Do not point an initial migration at a populated or unrelated database. If tables already exist, stop and reconcile migration history and backups first.

## 3. Register GitHub OAuth

Go to [GitHub developer settings](https://github.com/settings/developers) → OAuth Apps → New OAuth App. Use a recognizable local app name. Set the homepage to `http://localhost:3000` and the authorization callback to **`http://localhost:3000/api/auth/callback/github`**. Register, copy the client ID and create a client secret. Keep device flow off. Use a separate OAuth app for each hosted environment. [GitHub registration steps](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app)

## 4. Configure the server

Create the file only if absent. If you already have an environment file, edit just the missing settings. Never paste secrets into shell arguments. Use a trusted local editor and protect clipboard history.

~~~powershell
if (-not (Test-Path -LiteralPath .env.local)) { Copy-Item -LiteralPath .env.example -Destination .env.local }
git check-ignore .env.local .env .env.production
~~~

Generate an independent random secret locally with Node’s built-in cryptographic random generator. This command places the value on the clipboard without printing it. Paste it after `AUTH_SECRET=` in the local file, then clear the clipboard. Disable shared clipboard history first.

~~~powershell
node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('base64url'))" | Set-Clipboard
~~~

~~~powershell
Set-Clipboard -Value ' '
~~~

| Server setting | Requirement and purpose |
|---|---|
| DATABASE_URL | Required for accounts and connectivity check. Pooled PostgreSQL URL. |
| DIRECT_URL | Required only for migrations and Studio. Direct PostgreSQL URL. |
| NEXTAUTH_URL | Required for accounts. Exact canonical origin, locally `http://localhost:3000`. Use the stable v4 variable, without a path or query. |
| AUTH_SECRET | Required for accounts. Independent high-entropy secret for Auth.js, at least 32 characters. |
| AUTH_GITHUB_ID, AUTH_GITHUB_SECRET | Required OAuth app identifier and secret for the same environment. |
| GEMINI_API_KEY, GEMINI_MODEL, AI_ENABLED | Disabled by default. See [restricted Gemini setup](GEMINI_SETUP.md) for all required gates. |

Keep secrets out of `NEXT_PUBLIC_`, Git, logs and screenshots. Shell variables take priority over files. Next.js and Prisma load local environment settings from the project root. Avoid conflicting values. Never run database commands in an unverified environment.

## 5. Review and apply the existing migration

Read [the initial migration](../prisma/migrations/20261223000000_foundation/migration.sql). Confirm its destination privately. Deploy the reviewed SQL once using the direct URL. The last command verifies runtime connectivity and table readability through the pooled URL.

~~~powershell
npm run prisma:validate
npm run prisma:generate
npm run db:deploy
npm run db:check
npm run dev
~~~

A successful check reports nine readable tables. If it fails, verify database selection, TLS parameters, role permissions, branch availability and migration status. Do not reset anything. `npm run db:studio` opens a data editor with access to private rows including session tokens. Use only with disposable data on a trusted machine. For **future schema changes only**, `npm run db:migrate -- --name describe_change --create-only` uses Prisma migrate dev and needs a disposable development and shadow database with sufficient permissions. Decline any reset prompt. Review generated SQL before applying. Never use migrate dev in production.

## 6. Verify the live integration

1. Open [sign in](http://localhost:3000/login) on the exact configured origin. Avoid switching between localhost and 127.0.0.1. Choose **Continue with GitHub**. Review the profile permission and cancel if a repository grant is requested.
2. Expect a return to the workspace. Check the GitHub login, avatar, optional public email and join date in Settings. Reload to verify the session. Save preferences and explicitly restore them after a change.
3. Explicitly save permitted public GitHub metadata. Check it from another browser. Without a matching local snapshot, reimport the source to analyze it.
4. Sign out. Confirm that private cards disappear, guest saves return and a second authorized test account cannot read or change the first account's records. Test denial, callback cancellation and expired sessions. Delete only deliberately created disposable test data with separate confirmations. Account deletion needs a session created in the last ten minutes.
5. Record results without identifiers or secrets. The [testing guide](TESTING.md) separates automated coverage from these pending live checks.

## Hosting later

Use a dedicated HTTPS origin and set its corresponding `/api/auth/callback/github` URL. Set server variables separately for each hosted environment. Keep the direct URL in migration tooling. Use Node 24, install development tooling during builds, generate the client and run `npm run build`. Exclude migration execution from builds and requests. Redact OAuth callback query strings, cookies and database errors in hosting logs. Recheck free-tier limits, retention and [deployment controls](DEPLOYMENT.md) before any authorized release. No deployment is part of this phase.
