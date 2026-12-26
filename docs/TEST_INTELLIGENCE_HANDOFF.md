# Phase 12 inputs · Test intelligence

Phase 11 ends at review evidence. Wait for explicit authorization for [Phase 12](ROADMAP.md).

## Existing interfaces

- Start from the selected semantic Result in src/analysis/semantic/model.ts. Validate repo, snapshot, manifest, engine and completed timestamp against the active graph. Symbol IDs are snapshot-local. Span carries file identity, one-based lines and half-open offsets for the existing Monaco navigation callback.
- Use graph/build.ts Test vertices and TESTS, CALLS and IMPORTS evidence sites. Separate runtime, type and inferred layers. A test file import alone does not identify a runnable case. Consult semantic refs and calls for callback ownership and aliases.
- Reuse analysis/impact/trace.ts paths for changes. Resolve deleted evidence against the old graph and label historical cases separately. Result.quality carries measured complexity, file counts and fixed review prompts. Findings are optional context and cannot establish that a test covers a change.
- Keep analysis local, cancellable and isolated by snapshot. Never execute a repository, install test dependencies or send code to Gemini. Saved projects use the existing opt-in storage boundary. Keep demonstration data isolated.

## Verification targets for the next phase

Follow the [fixture](REFERENCE_FIXTURE.md) and [testing plan](TESTING.md). Hand-label runnable and historical cases before evaluating ordering. The A calculation should rank T first. Reject stale A coverage on B and keep O historical. Reject aggregate-only data as evidence for individual cases. Include deterministic ties, missing tests, unresolved paths and the full-suite reminder. No coverage ingestion or ranking is implemented in Phase 11.
