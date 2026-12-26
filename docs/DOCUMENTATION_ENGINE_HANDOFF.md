# Phase 13 inputs · Documentation and reporting

Stop at Phase 12. Begin implementation only after explicit authorization and review of the [roadmap](ROADMAP.md).

## Evidence available locally

- Use the selected semantic Result, with repo, snapshot, manifest, completed timestamp, version and graph validation. Spans use half-open offsets and one-based lines. Include partial-analysis warnings and separate unresolved, inferred, type and runtime evidence.
- The graph provides module links, cycles and source sites. Result.quality supplies measured values and fixed candidates. Call findings with the chosen limits. The Phase 9 report contains separate before and after traces, with base-only evidence for deletions.
- Result.testFiles stores registrations, callback identity and static status. recommend in src/analysis/recommend.ts joins one revision and its matching trace with optional local coverage. Selection.rows is ordered by evidence. A tier below four is a recommendation for an active file on that side. Keep the base historical. Unknown entries and filename candidates are inventory only. No pass, failure or runtime outcome is available.
- See [test evidence rules](ALGORITHMS.md) and [coverage contract](TEST_INTELLIGENCE.md). Keep coverage in memory. Aggregate counts cannot identify cases. Always include the full-suite warning. Use checklist only for the corresponding trace. Do not assume optional inputs were loaded.
- Existing local export helpers include src/features/workspace/report-output.ts and src/analysis/quality-report.ts. Treat text, paths, labels and diagrams as untrusted. Escape by output format, preview sensitive paths and support redaction. Preserve offline operation, isolation of sample and imported records, and the existing AI boundary.

## Future checks

Use both [fixture revisions](REFERENCE_FIXTURE.md), missing evidence, hostile labels and offline runs. Compare deterministic output and verify source locations against the correct revision. Recheck print accessibility and ensure sample facts never fill missing local data.
