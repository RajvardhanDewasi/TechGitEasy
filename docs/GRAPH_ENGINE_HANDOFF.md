# Phase 6 input contract

Phase 5 ends at records. Graph construction, cycle detection and impact remain separate work.

1. Open the scoped Phase 4 Project using [the input handoff](ANALYSIS_ENGINE_HANDOFF.md). Load readSemantic(project.meta) from the same localWorkspace or use the successful memory result. Require valid(result, input(project.meta, project.files)) from [index](../src/analysis/semantic/index.ts). A null cache needs a new run. Never substitute PaperTrade.
2. Read [Result, Records, Span, Site, Binding, Declaration, Call and Route](../src/analysis/semantic/model.ts). Partition every key by scope, repo, snapshot and engine version. Check manifest, mode, partial, status, warnings and parsed flags. Resolve normalized path to Project file ID once. Only Project files contain full code. Result.files carries source IDs, paths, config, parse and AST counts.
3. Use symbols.id for local declarations and parent for containment. Keep logical keys for later candidate matching only. Use at to open evidence and nameAt where available to highlight the binding. Keep declaration, reference and call spans separate.

| Records | Future use | Evidence rule |
|---|---|---|
| symbols | DEFINES | File ID to symbol ID at declaration |
| imports and exports | IMPORTS and re-export provenance | Internal path names the immediate file. Target may name the original declaration beyond a barrel. Preserve typeOnly. Deduplicate file edges by written statement when appropriate and retain binding sites. |
| refs | Navigation, JSX, heritage and type evidence | Target is a declaration, owner can be absent at module scope. Argument or identifier use cannot establish execution. |
| calls | CALLS | Require semantic mode, resolved status and target. Use owner or module source. New can target a class. Preserve optional and awaited flags. |
| routes | HANDLED_BY | Key route by its ID in snapshot context. Follow an available controller target. Keep framework, prefix and inferred or partial path evidence. |
| requests | REQUESTS | matches contains route IDs for potential exact method/path matches. Never promote inference to a confirmed call. |
| operations | READS or WRITES candidate | Preserve model, operation, action, owner and evidence. No schema or live database proof. |
| diagnostics | Missing evidence | Show stage, category, code and optional span. Include unresolved sites separately. |

External, builtin, computed, missing, syntax and unresolved statuses cannot establish an internal runtime link. Internal denotes a file match. Resolved denotes a binding under the recorded rule. Partial files still require visible limitations. A local cache contains sensitive data. Never send graph inputs to the server.

Illustrative projections of [fixture B](../tests/fixtures/semantic.ts), with shortened identifiers for readability. Use the full IDs and spans from the actual result.

~~~json
{
  "file": {"path":"service.ts","id":"S"},
  "symbol": {"id":"P2","name":"calculatePortfolioValue","at":{"line":2,"endLine":5}},
  "import": {"specifier":"@/lib","local":"valueOf","path":"src/lib/index.ts","status":"internal"},
  "call": {"owner":"S5","target":"P2","kind":"Call","status":"resolved","at":{"line":7,"column":8}}
}
~~~

The service imports the barrel while the call reaches the underlying function. Preserve both facts. Test against the [reference fixture](REFERENCE_FIXTURE.md) before implementing any traversal.
