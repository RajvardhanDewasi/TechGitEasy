# Phase 9 input contract

Phase 8 supplies navigation and evidence only. Start with the [roadmap](ROADMAP.md) and [reviewed versions](REFERENCE_FIXTURE.md).

| Input | How to use it |
|---|---|
| [Project](../src/ingestion/analyze.ts) | Keep both immutable revisions available. Read original text by path and verify file ID. Record missing or partial inputs. |
| [Semantic records](../src/analysis/semantic/model.ts) and [index](../src/analysis/semantic/index.ts) | Validate engine, repository, snapshot and manifest separately for each revision. Resolve references by target ID within that result. Names alone cannot establish identity across revisions. Preserve ambiguous and missing matches. |
| [Graph](../src/analysis/graph/build.ts) | Use full records, never the grouped or filtered map. Inspect edge direction and layer. CALLS points from caller to callee. TESTS is inferred from a registered callback and supplies no executed coverage. Keep structure and type edges distinguishable. |
| [Inspect](../src/features/workspace/inspect.tsx) and [Source](../src/features/workspace/source.tsx) | Use the receiving revision's Navigate callback with the actual site span and optional declaration from the same result. Open that revision first. A removed site belongs to the old project. |
| [Local storage](../src/storage/local.ts) | Editor tokens and sorted file ordinals apply only to one saved revision and partition. Keep code, paths and symbols out of routes and server requests. Unsaved imports stay in memory. |

## Evidence checks

- Preserve half-open UTF-16 ranges and one-based display coordinates, including CRLF. A declaration may start before its name. Keep a call site's range separate from the definition.
- Reuse [alias and search tests](../tests/unit/source.test.ts) and [browser navigation](../tests/e2e/source.spec.ts). Check S7 → P2–5 → S7 in both revisions. Verify old-only fee evidence and added rounding separately.
- For future analysis report possible effects, source-backed reasons, revision, inference and any truncation. Keep unresolved references visible without inventing edges. Do not infer observed breakage or test execution from static evidence.
