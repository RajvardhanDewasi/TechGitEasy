# Repository ingestion · Phase 4

## Try it on Windows

1. Run `npm ci` and `npm run dev` from the root with Node 24. Open [Import Repository](http://localhost:3000/workspace/import). Guest access works without a provider.
2. Enter `RajvardhanDewasi/TriageDesk`, leave the branch empty and select **Preview repository**. Check the owner, public visibility, size estimate, selected branch and commit. To change branches, choose from the first 100 results or type the branch and preview again.
3. Alternatively select **Upload ZIP**, drop a clean archive or use Browse. Confirm extraction. An archive with `project/package.json` and `project/src/app.ts` is sufficient. Do not include credentials.
4. Review counts and warnings. Choose **Explore in memory** for an unsaved session or **Save local repository** for browser persistence. An existing match can be reopened. For a changed snapshot review the proposed project before saving. Cancel or start over to discard the pending result.
5. Open the overview. Check language totals and evidence. Open Code Explorer, search file paths or text, select a line and switch tabs. After refresh, reopen a saved snapshot from Repositories. Confirm **Remove local copy** to remove its history. Cloud deletion is separate.

## Data flow and network

The [form](../src/features/workspace/importer.tsx) validates inputs. [Intake](../src/features/workspace/intake.tsx) owns one active operation, cancellation, preview and save confirmation. The [module worker](../src/workers/import.worker.ts) normalizes GitHub or ZIP entries, filters, decodes, hashes, detects evidence and builds a virtual filesystem. The [inspector](../src/features/workspace/inspect.tsx) reads the resulting project. No source or ZIP request travels through a Next.js proxy.

[GitHub adapter](../src/ingestion/github.ts) accepts owner/repo, canonical GitHub HTTPS addresses, optional .git and tree/branch paths. It rejects credentials, parameters, unexpected hosts, traversal and ambiguous encodings. A typed ref overrides the URL branch. The default comes from repository metadata. Public REST requests omit cookies, credentials and referrers. Redirects are rejected, so use the canonical current address after a rename.

Preview uses repository metadata, commit resolution and a branch list. Import requests the recursive Git tree at the resolved tree SHA. A truncated tree is rejected. Regular files only, four raw reads at a time, paths encoded by component, immutable commit in every URL. Repeated blob IDs share one read. The public REST blob alternative could consume a request per file. Archive downloads can redirect and would transfer ignored contents. Raw reads avoid those costs. GitHub reports an estimate in KB. Accepted bytes are measured separately.

The [unauthenticated REST budget](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api) is normally 60 requests per hour per originating IP. A normal flow uses four REST requests and separate raw requests. Access denial or 429 stops the job. There are no automatic retries. Individual lost raw files produce partial status, explicit skips and a ZIP recommendation. No files means failure. Network errors, redirects, quota, timeouts and CORS restrictions can require ZIP. Requests time out after 25 seconds, JSON envelopes are limited to 4 MB. GitHub login does not provide import authority.

## ZIP and limits

[ZIP reader](../src/ingestion/zip.ts) uses zip.js native streams in the dedicated worker, with signature, overlapping record and local filename checks. It validates the entry list before decoding files and counts actual emitted bytes including ignored entries. Ignored bytes go to a discard sink. Declared size and actual size must agree. Reject encryption, symlinks, nonempty directory payloads, unsafe paths and collisions. Nested archives are skipped and never recursively opened.

| Limit | Starting value |
|---|---|
| ZIP input | 25,000,000 bytes |
| Expanded ZIP including excluded data | 50,000,000 bytes |
| Supported candidates | 500, including text assets before content screening |
| Individual supported file | 500,000 bytes |
| Entries including directories | 5,000 |
| Directory depth | 50 |
| Path length | 512 UTF-16 units |
| ZIP worker deadline | 30 seconds from ZIP reader readiness through scan and statistics |
| Active import | One per mounted workspace import controller |

See [configuration](../src/config/app.ts). Paths use forward slashes and NFC Unicode. Reject empty segments, absolute paths, drive prefixes, parent traversal, control characters, reserved names and case-insensitive duplicates or file/directory conflicts. Strip a common ZIP wrapper when safe, retaining common meaningful roots such as src, packages and tests. Multiple manifests retain their paths. These are initial safeguards, not a benchmarked guarantee for lower-memory devices.

## Evidence and statistics

[Scanner](../src/ingestion/scan.ts) excludes dependency trees, version control, generated output, caches, environments, credential-like names, env files including examples, key formats, minified bundles, maps, nested archives, executables and unsupported extensions. Fatal UTF-8 decoding, binary indicators and common credential patterns screen remaining content. Heuristics can miss secrets or exclude legitimate text. Inspect input before importing. Excluded paths and reasons stay local. Excluded contents are never saved.

Support JS, MJS, CJS, JSX, TS, MTS, CTS and TSX. Also recognize JSON, HTML, CSS, SCSS, Markdown, SQL, Prisma, YAML, text, Dockerfile, Python, Java, C, C++, Dart, Go, Rust, PHP, Vue and Svelte. Display is read-only with lightweight Monaco tokenization. No language services, config evaluation, HTML rendering, script execution or dependency installation. Raw text preserves line endings. CRLF, CR and LF split lines. Empty files have zero lines. A final newline adds no extra line. Whitespace-only lines count as blank.

[Statistics](../src/ingestion/analyze.ts) use accepted bytes for primary language and percentages. Every accepted file has one category. Source line totals include source and test candidates. Largest files are the five largest in those categories. Directory counts exclude the virtual root. Discovered totals include file candidates and skipped paths. Processing duration covers worker retrieval or extraction through statistics, excluding preview, worker and ZIP module downloads, user review and persistence.

Detection reads package.json as data across all accepted packages, separating dependencies and devDependencies. Versions and evidence paths accompany matches. Node.js uses engines.node. Config filenames and schema.prisma add hints. The mapping covers React, Next.js, Vue, Angular, Svelte, Vite, Express, NestJS, Fastify, Prisma, Mongoose, PostgreSQL and MongoDB clients, Drizzle, Tailwind, Sass, Styled Components, Redux, Zustand, Jest, Vitest, Playwright, Cypress, TypeScript, ESLint, Prettier and Docker. A client declaration provides no evidence of a running database. Invalid manifests generate warnings. At most 10,000 declarations are retained. No internal dependency or semantic numbers are inferred.

## Storage, recovery and privacy

[Dexie v2](../src/storage/local.ts) adds imports, versions and texts to the existing guest/account partitions. One transaction bulk-inserts files and version metadata then publishes the history entry. Cancellation aborts the transaction. Failed storage leaves an in-memory result available. Deletion removes every local version in the selected repository. Explicit account changes never associate guest records.

Files use SHA-256 of original bytes and a separate path-based ID. The manifest hashes ordered path/hash pairs for accepted files. ZIP snapshots use that manifest, so wrapper and entry ordering are irrelevant after normalization. ZIP project grouping uses the archive basename. Renaming a display label leaves identity alone. Identical ZIP content can reopen under another filename. Changed files in an archive with another basename start another project. GitHub groups by lowercased owner and repository and combines commit with manifest. Rechecking an unchanged commit currently repeats retrieval before deduplication. Partial copies cannot replace complete copies under the same key.

Cloud approval appears only on complete public GitHub results for signed-in users. The preview shows the exact label, public URL, commit, digest, file count and language counts. Server treats these as user-reported. Each approved GitHub commit has a separate cloud entry. ZIP metadata has no sync path. Missing local source requires reimport. Apply the [nullable metrics migration](../prisma/migrations/20261224000000_pending_metrics/migration.sql) on a reviewed account database before enabling those writes. Existing PaperTrade summaries retain their counts. Failure to sync never rolls back a local import.

## Limits of this release

The browser can evict data. IndexedDB partitions do not encrypt it. Search sends a structured clone of accepted text to a temporary worker and returns the first 100 matching lines. Large inputs can consume several times their file size across strings, messages and editor models. Private paths stay out of routes. Refresh returns to the catalog or import screen. Imported projects use their own overview and explorer. The sidebar sample selector remains the entry to demo-only semantic tools. No production parser, graph, impact, AI, quality scoring or coverage exists.
