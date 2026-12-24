# Phase 5 input contract

Phase 4 ends at inert text, identity, statistics and declared technology evidence. Phase 5 now consumes this contract. See [semantic records](SEMANTIC_ANALYSIS.md) and the [next handoff](GRAPH_ENGINE_HANDOFF.md).

## Reading a snapshot

Use the [account provider](../src/features/account.tsx) to obtain the active scope. For React components the [device helper](../src/features/workspace/device.tsx) loads Dexie on demand. Outside React use the [storage service](../src/storage/local.ts) directly.

~~~ts
import { localWorkspace } from "@/storage/local";
import type { Project } from "@/ingestion/analyze";

async function read(scope: string, repo: string, snapshot: string): Promise<Project> {
  const workspace = localWorkspace(scope);
  return workspace.openImport(repo, snapshot);
}
~~~

`listImports()` returns Imported records with stable repo, display name, lastOpenedAt and newest-first history. Each entry includes snapshot, manifest, origin, time, counts, primary language, stack and partial flag. Opening a version checks the format and file count and updates last access. `saveImport(project, signal)` atomically saves and returns false for an existing key. `renameImport(repo, name)` changes the local label and `deleteLocalRepository(repo)` removes all versions. Unsaved projects have exactly the same Project shape.

## Types and units

- [Project, Meta and Origin](../src/ingestion/analyze.ts) derive from `analyze`. Project contains meta, root and files. Meta includes repo, snapshot, manifest, origin, version, partial, skips, warnings, bytes, languages, technologies, packages, categories, accepted, directories, lines, largest, time and duration. Times are epoch milliseconds and elapsed milliseconds respectively. ZIP origin has source and name. GitHub additionally has owner, url, branch and commit.
- [TextFile and Folder](../src/ingestion/scan.ts) define the normalized filesystem. Each Project file extends TextFile with repo and snapshot. Fields are id, path, name, ext, language, kind, bytes, lines, blank, code and hash. The path is a case-preserving normalized relative path. The ID is SHA-256 of the UTF-8 path. Hash is SHA-256 of the original bytes. IDs are stable at the same path across edits. Qualify them by scope, repository and snapshot. Renames require evidence.
- Root has an empty path. Folder contains name, path, children, files (full relative paths), count and bytes. All accepted files are readable text, so count also gives supported text file count. Traverse sorted children before sorted files. Build a path map once from project.files. Reject missing references and never convert virtual paths to host filesystem reads.
- [Worker contracts](../src/ingestion/messages.ts) define Start and Reply. Every message has an id. Start variants are zip with File, github with Preview, search with query and path/code rows, and cancel. Reply variants are progress with stage, done, total, bytes, skipped and elapsed, ready with project, matches with hits, and error with message. A zero total means unknown. Search hits have path, one-based line and bounded text. The [worker](../src/workers/import.worker.ts) is single-use. The [controller](../src/features/workspace/intake.tsx) rejects stale jobs and terminates the worker on exit. Ready means the scan returned. Check meta.partial separately.
- [Existing parser sandbox](../src/workers/analysis.worker.ts) has a different two-file protocol. Keep its smoke test. PaperTrade fixture symbols and relationships must never populate imported results.

## Consumer requirements

Select files by extension, including configuration and test candidates written in JavaScript or TypeScript. Use read-only virtual compiler inputs, one-based displayed lines and half-open UTF-16 offsets into unchanged code. Never execute configuration, resolve through Node filesystem access or install packages. A missing or excluded file is unknown evidence. Propagate partial results and diagnostics.

Keep immutable versions. Cache only when file content, parser version, settings, language and resolution context match. A path move, config change or changed dependency can invalidate unchanged consumers. Compare manifests first, then file IDs and hashes. A skipped-only ZIP change can share the accepted manifest. Revalidate outdated or damaged rows before analysis. Stage results under an independent job ID and publish atomically only after validation. Add explicit capability states before enabling graph, impact or test intelligence. Never expose private evidence through application routes or approved cloud summaries.
