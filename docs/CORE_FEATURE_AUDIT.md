# Core feature audit · Phases 0–13

This audit describes the local implementation at the Phase 13 boundary. [Progress](PROGRESS.md) records earlier checks. [Evaluation](ANALYSIS_EVALUATION.md) distinguishes controlled fixtures from wider performance or accuracy claims.

## Implemented and partially implemented

| Phase | Status | Available behavior and boundary |
|---|---|---|
| 0 · Planning | Implemented | Specification, roadmap, reference fixture, architecture, evaluation and trust rules. |
| 1 · Foundation | Implemented locally | Next.js, strict TypeScript, npm quality checks and production build. A hosted deployment is outside these checks. |
| 2 · Interface | Implemented with sample views | Guest navigation, design system and PaperTrade screens. Imported repositories use a separate analysis workspace. |
| 3 · Persistence and accounts | Partial verification | IndexedDB partitions and erasure, optional GitHub sessions, Prisma metadata and account routes. Live provider behavior and multi-connection quotas need independent verification. |
| 4 · Ingestion | Implemented within limits | Public GitHub and local ZIP, filtering, snapshot identities and local saving. No authenticated private GitHub retrieval. |
| 5 · Semantic analysis | Implemented within language scope | Browser TypeScript AST, declarations, references, imports, calls and selected framework patterns. Dynamic dispatch, missing libraries and partial input can remain unresolved. |
| 6 · Graph | Implemented | Typed links and evidence, adjacency, traversal, cycles, shortest paths, condensation and ranking. Unknown links remain unresolved. |
| 7 · Architecture | Implemented | Imported React Flow graph, layouts, filtering, inspector, source jumps and exports. Initial display limits and grouping do not remove stored data. |
| 8 · Code Explorer | Implemented within index scope | Read-only Monaco, navigation, references, search and local state. Semantic actions depend on resolved records. |
| 9 · Impact | Implemented with heuristics | Component and two-snapshot traversal, change classifications, old and new evidence, diff and reports. Rename detection is conservative. No prediction of certain failure. |
| 10 · Assistant | Restricted | Local retrieval on imports. Optional authenticated Gemini calls only for reviewed sample A contexts with consent, eligibility, quotas and citations. Provider tests use doubles. |
| 11 · Quality | Implemented with heuristics | Configurable structural metrics, maintenance findings, evidence and exports. Duplicate, unused and unreachable candidates require review. |
| 12 · Test intelligence | Implemented with limits | Static Jest/Vitest registrations, file selection, optional coverage, historical evidence and checklists. Aggregate coverage cannot rank individual tests. No test execution. |
| 13 · Documentation | Implemented with limits | Local templates, six report types, editor, contents, revision history, diagrams and exports. See [documentation](DOCUMENTATION.md) for truncation, formatting and schema limits. |

## Demonstration-only behavior

- The landing walkthrough, PaperTrade A/B views, sample reports and scripted answers use bundled data. Imported workspaces never substitute those findings for missing analysis.
- The optional document explanation reuses one of the five approved PaperTrade A questions. Only a validated answer can be appended. No general-purpose Gemini rewriting of arbitrary documentation is available.

## Missing or unverified behavior

- No arbitrary-language compiler, complete dynamic dispatch resolver, comprehensive database introspection or authenticated private GitHub clone.
- No general Mermaid editor or runtime, rich Markdown extensions, collaborative document editing, automatic repository writes or cloud source storage. The SVG preview represents generated edges, not arbitrary pasted diagram code.
- No empirical fault-detection claim, live Gemini or billing verification, production database contention benchmark or exhaustive large-device capacity guarantee. PDF pagination depends on the browser. Automatic redaction cannot certify confidentiality.
- This audit covers Phases 0–13. See [advanced tools](ADVANCED_TOOLS.md) for the subsequent extensions.
