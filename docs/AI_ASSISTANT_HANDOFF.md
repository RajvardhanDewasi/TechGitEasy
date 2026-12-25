# Phase 10 input contract

Phase 9 ends at deterministic local evidence. There is no live AI integration. Consult the [roadmap](ROADMAP.md), [API](API.md), [ownership handoff](BACKEND_HANDOFF.md) and [environment setup](ENVIRONMENT_SETUP.md) before implementing the next phase.

## Reusable local evidence

- [Review](../src/features/workspace/review.tsx) keeps the current Project, a validated Result and an optional saved base. The [report](../src/analysis/impact/job.ts) carries separate before and after traces. Always resolve numeric offsets against the matching graph and completion stamp. Never reuse a base index on the head.
- [Trace](../src/analysis/impact/trace.ts) stores the seed and an array of edge indices in reverse traversal order. Start at the seed. Each edge points from the dependent to the preceding node. Use its sites for citations. Labels alone do not identify declarations. Navigate using the original span and its revision. Coordinates are one-based, offsets half-open UTF-16.
- [Report projection](../src/analysis/impact/report.ts) supplies local presentation data. It contains private names, paths and locations and is unsuitable as a server payload. Keep exports and questions on device. Cache hits, opening evidence and following graph links must trigger zero provider calls.
- Read [priority rules](ALGORITHMS.md) and [measured misses](ANALYSIS_EVALUATION.md). Explain potential dependents, test candidates and incomplete results. Never turn review priority into a probability. Import evidence is weaker than a resolved call. Test execution and coverage have not been established.

## Boundary for future work

Retain a usable offline response with citations and explicit gaps. Preserve PaperTrade isolation. Only a separately approved public sample revision, authenticated owner, reviewed excerpts and an explicit submission can enter the optional server workflow. Reconstruct allowlisted snippets by verified IDs on the server. Treat repository strings and user text as untrusted. Reject arbitrary sources, stale IDs and cross-account references. Keep keys server-only, enforce transactional limits and unique requests, and validate citations before display. No model tools, automatic calls, retries or paid fallback.

Test disabled access, denied local imports, stale and fabricated citations, concurrent budget exhaustion and local fallback with isolated doubles. Preserve [impact browser coverage](../tests/e2e/impact.spec.ts). Phase 10 requires separate authorization.
