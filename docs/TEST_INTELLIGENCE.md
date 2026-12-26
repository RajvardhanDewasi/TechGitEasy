# Test intelligence

Open an analyzed import and select Test Intelligence. Inspect discovered files or choose a component and Trace impact. For a saved comparison choose a base and Compare snapshots. Base paths show historical evidence only. Head paths show the current checklist. Switch from an existing Impact Analyzer result with Recommend regression tests.

Search by filename, case or reason. Select a priority twice to clear it. Expand registrations to inspect cases and resolved links. Open evidence at the cited line. Export JSON for complete structured evidence or Markdown and Print / PDF for a checklist. Exports include all priorities, independent of filters. Review paths and test names before sharing. Nothing is executed.

## Local coverage

Open Local coverage after tracing. Use one report per view. Switching sides, leaving the view or tracing again clears imported evidence. Imports stay in memory. No scripts, source maps or runner configuration are loaded.

- Istanbul coverage-final.json uses statementMap and matching s counters. LCOV uses SF, DA and end_of_record. Meters show positive records over reported records. Repeated records count separately. Neither format alone proves the revision or identifies tests. These counts never promote a recommendation.
- Use the following per-test JSON shape for positive, one-based inclusive source line intervals collected independently for one test file at a time. Replace both identifiers with the values displayed for that side and runner with jest or vitest. The example is illustrative.

~~~json
{
  "snapshotId": "snapshot-from-current-view",
  "manifest": "manifest-from-current-view",
  "runner": "vitest",
  "runId": "controlled-run-1",
  "records": [
    {
      "testPath": "tests/portfolio.test.ts",
      "sourcePath": "src/domain/portfolio.ts",
      "coveredRanges": [[3, 4]]
    }
  ]
}
~~~

Identity mismatches are stale and ignored. Only active static registrations with a compatible runner qualify. A global registration can belong to either runner. Matching checks establish structural consistency with the supplied snapshot, not authenticity of a locally supplied report. A file-level run cannot establish which case hit a line. No denominator is inferred from positive ranges.

Use exact project-relative paths or absolute paths with one unique repository suffix. Backslashes and a leading ./ are normalized. Traversal, URLs, ambiguous matches, unknown files, invalid counts and out-of-bounds ranges reject the import. Rejected input leaves previous results visible. Use Clear coverage to return to static evidence. Limits are 5 MiB, 1,000 distinct raw paths, 10,000 manifest entries and 50,000 total records. Split larger reports outside the app.

See [ranking rules](ALGORITHMS.md) and [evaluation](ANALYSIS_EVALUATION.md). Always run the complete regression suite in a trusted environment before release.
