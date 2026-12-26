# Optional Gemini setup

The default is local search. Imports including public GitHub projects and ZIPs have no generation path. The offline PaperTrade demo remains separate. Only five curated questions about the bundled PaperTrade A revision can reach the provider. The server reconstructs excerpts and checks pinned SHA-256 digests. A changed sample needs another review before it can be used.

## Eligibility and free use

1. Read Google's [additional terms](https://ai.google.dev/terms), [available regions](https://ai.google.dev/gemini-api/docs/available-regions) and [pricing](https://ai.google.dev/gemini-api/docs/pricing). Access must be professional or business use by adults in permitted regions. Do not enable this for a consumer, public student or mixed-age audience or an application likely to be accessed by minors. Free API clients cannot be offered in the EEA, Switzerland or UK. Login alone does not verify age or region. Keep the entire client access-controlled and verify every permitted user independently. Leave generation disabled if eligibility is uncertain.
2. Unpaid prompts and responses can be used for product improvement and reviewed by humans. Never include confidential, personal or sensitive content. Do not enable live access for private source. Users must review each excerpt and approve each send.
3. Configure [GitHub authentication and PostgreSQL](ENVIRONMENT_SETUP.md). Use the existing migrations. Provision a dedicated unbilled project and a server key in [AI Studio](https://aistudio.google.com/api-keys). Restrict it to Gemini and avoid other workloads. Confirm the stable [Gemini 3.5 Flash-Lite](https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite) text model is free for this project. There is no billing discovery API check here. Disable generation before changing billing, model, eligibility or limits.
4. Inspect the project's actual [active rate limits](https://ai.google.dev/gemini-api/docs/rate-limits). Enter the lowest verified applicable ceilings as integer values, including any stricter operator caps. No defaults for shared limits. Leave disabled if another applicable limit cannot be enforced or if any value is unknown.

## Server environment

Use secret storage or a git-ignored local environment. Never prefix these names with NEXT_PUBLIC_. This safe template intentionally disables calls.

~~~dotenv
AI_ENABLED=false
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.5-flash-lite
AI_ALLOWED_USERS=
AI_ELIGIBILITY_VERIFIED=false
AI_FREE_PROJECT_VERIFIED=false
AI_USER_RPD=5
AI_USER_RPM=2
AI_GLOBAL_RPD=
AI_GLOBAL_RPM=
AI_GLOBAL_TPM=
~~~

Fill the key and three shared limits. AI_ALLOWED_USERS is a comma-separated list of internal authenticated User IDs, not GitHub names. Only after completing all checks set the two verification flags and AI_ENABLED to true and restart the server. Keep the flags false on a public capstone preview. Disable with AI_ENABLED=false and restart. No automatic upgrade, alternate model or provider retry.

## Verify without spending quota

Use the automated tests with mocked providers. No live key is necessary. On PaperTrade → AI Assistant choose Review Gemini sample questions. Check eligibility and usage calls the application only. Review the question and excerpts. Send to Gemini is a real submission only on a configured eligible account. A cache hit avoids generation. No prior messages are included. The editor opens cited lines. Citation membership cannot prove the answer is correct.

Per-user limits can only be lowered. Daily counters reset at midnight Pacific time. Minute counters roll over 60 seconds. Each shared ceiling is multiplied by 0.8 and rounded down. Each attempt reserves 8,800 tokens including 800 for output. The single fixed text prompt is capped at 3,000 UTF-8 bytes including instructions and context, with no tools, uploads or conversation history. This conservative bound leaves headroom under 8,000 input tokens. No token-count API request is made. Failed or uncertain sends consume their reservation. Provider throttling pauses the project for at least a minute. Check usage later rather than resubmitting automatically.

Live calls and production PostgreSQL contention require independent verification in an eligible environment. The automated database runs use a disposable PGlite instance.