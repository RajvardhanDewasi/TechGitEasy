# Analysis methods and evaluation rules

Proposed algorithms for [the pipeline](ARCHITECTURE.md). All examples are expectations. No benchmark or accuracy result exists. Use [PaperTrade](REFERENCE_FIXTURE.md) as the first independent answer key.

## Conventions

An edge points from a consumer to what it depends on. Incoming neighbors of a function are its callers. Use a relation-specific projection, so a cycle of file imports is distinct from a cycle of calls. Let V count vertices, E count site-level edges in that projection and N count input bytes or tokens as stated. Space bounds include retained outputs unless separated. Assume constant average lookup in a map, bounded identifier operations and adjacency already in canonical order. Where ordering is needed, pre-sort by path, offset, relation and ID at up to O(E log E + V log V) time. Limit iterations, result pages and simultaneous compiler programs.

## 1. Import, parse and index

### Safe scan and identity

**Input** is a ZIP stream, approved sample or pinned public tree. **Output** is a virtual file map, manifest, skipped counts and diagnostics. Use it to make reanalysis reproducible.

```text
check outer size and directory bounds before allocation
for entry in bounded enumeration
    validate kind and normalized root-relative path, reject collisions
    for chunk in streamed entry
        add actual bytes to total even when discarding the entry
        abort on global, time, entry or accepted-source limits
        if accepted, hash bytes and keep bounded text
    record allowed metadata and reason for exclusions
digest sorted length-prefixed path and content-digest pairs
```

For F entries, expanded bytes N and retained text B, O(N + F log F) time under bounded path lengths and linear decoding, O(B + F + chunk size) space. Bound compressed input separately. Reject nested and unsafe entries. No manifest can assert that an unsupported file was analyzed. Test reordered entries, Windows paths, Unicode collisions, actual vs declared size and ignored bytes over the cap.

### Symbol extraction and resolution

**Input** is virtual sources, safe config and bundled declarations. **Output** is a symbol table, typed references, spans and diagnostics for navigation and graph building.

```text
build virtual program with allowed options
for syntax node in each file
    record declaration, scope, export, reference or registration with original span
for reference in collected references
    try allowed path candidates and checker symbols
    follow aliases and re-exports until declaration, ambiguity or repeated binding
    emit resolved target, external package or diagnostic with reason
run bounded framework rules over recognized syntax
```

For A syntax nodes, R references and at most H candidate or alias steps per reference, explicit work O(A + R × H) plus compiler parse/check time. Space O(A + R + H) plus compiler state. Do not assume a linear bound for compiler inference. Cache completed resolutions by file and settings. Alias cycles and absent types may preclude precision. Test TSX, destructuring, scoped methods, ambiguous barrels, type-only imports, aliases, CRLF, non-BMP offsets, duplicate names and dynamic callbacks. Syntax-only mode cannot claim checker resolution.

### Build bidirectional graph

**Input** is declarations and reference evidence. **Output** is nodes, adjacency and separate unresolved diagnostics. Use it for navigation in either direction.

```text
register each node by immutable snapshot ID and location
for evidence in references
    if target missing, store diagnostic and continue
    validate endpoints belong to same snapshot
    deduplicate only identical endpoints, relation, class, rule and site
    append one edge ID to outgoing[from] and incoming[to]
```

O(V + E + U) expected time and space before sorting for U unresolved records. Multiple calls at distinct lines retain multiple sites. Check that every forward entry has exactly one reverse entry, no dangling targets exist, and repeating the same extraction is idempotent. A valid endpoint alone does not establish runtime execution.

## 2. Traversal and layout

### Breadth-first search, reverse dependencies and shortest paths

**Input** is one or more seeds, a direction and permitted relations. **Output** is minimum hop distance and a predecessor edge per reached node. Use outgoing traversal for “what does this use?” and incoming traversal for “who uses this?”. All edges have unit cost.

```text
enqueue distinct ordered seeds at distance 0
while queue has items
    remove front u
    for edge in selected adjacency of u
        v = opposite endpoint
        if boundary prevents exploring an unseen v, mark partial and continue
        if unseen v
            distance[v] = distance[u] + 1
            predecessor[v] = (u, edge)
            enqueue v
walk predecessors from requested finding back to a seed
```

O(V + E) time, O(V) extra space with one predecessor, O(path length) to reconstruct one path. Use a queue cursor. For all equally short explanations retain tied predecessors with O(E) extra storage, then enumerate only a bounded page. All simple paths may grow exponentially. Shortest means fewest steps, never most likely failure. Test diamonds, ties, disconnected vertices, multi-seed distance zero, a self-loop and cycle termination.

### Depth-first search

**Input** is a projection and roots. **Output** is discovery and finish order plus back edges for exploration or checking the condensed graph.

```text
for unvisited root
    mark active and push frame with next-neighbor cursor
    while stack nonempty
        advance top frame
        if next neighbor unvisited, mark active and push it
        else if neighbor active, record back edge
        if exhausted, mark finished and pop
```

O(V + E) time and O(V) working space plus recorded edges. Use explicit frames to avoid browser recursion depth. Discovery order depends on neighbor order and cannot guarantee shortest paths. Test a long chain, a cross edge into a finished subtree and disconnected roots.

### Tarjan strongly connected components

**Input** is a directed file or call graph. **Output** is maximal sets of mutually reachable vertices. Use this for true cycles and to group modules for layout.

```text
visit(u)
    index[u] = low[u] = next unique discovery number
    push u onto component stack and mark onStack
    for v in outgoing neighbors
        if undiscovered v
            visit(v)
            low[u] = min(low[u], low[v])
        else if onStack[v]
            low[u] = min(low[u], index[v])
    if low[u] equals index[u]
        pop through u, clearing onStack, into one component
visit every still undiscovered vertex
```

O(V + E) time, O(V) auxiliary space. Implement recursive pseudocode with explicit frames. Only groups larger than one or singletons with a genuine self-edge count as cycles. A component need not be one simple loop. Test X/Y, a singleton with and without self-loop, linked cycles and a one-way bridge.

### Condensation and topological sorting

**Input** is component membership and edges. **Output** is ordered groups for a layered diagram or analysis scheduling.

```text
replace endpoints by component IDs and drop internal and duplicate links
compute indegree for each group
queue zero-indegree groups
while queue nonempty
    emit front group and decrement each successor indegree
    enqueue successors reaching zero
require emitted count equals group count
```

O(V + E) expected time and space with set deduplication and FIFO queue. Consumer-first ordering follows the stored direction. Reverse the order for dependency-first analysis. Several valid orders can exist. Test that every cross-group edge respects the result and reject raw cyclic input without claiming an order.

### Importance ranking

**Input** is a module graph without type-only imports. **Output** is distinct incoming consumer count for review. Normalize by V − 1 for V > 1, otherwise mark unavailable. Exclude self-links.

```text
for module count unique other importing modules
sort by descending count then normalized path
optionally distribute damped rank through outgoing neighbors for bounded rounds
```

Degree ranking takes O(V + E + V log V) time and O(V + E) space. Optional PageRank starts at 1/V for V > 0. At each round assign each node (1 − d)/V plus d times the incoming sum of previous rank divided by each sender's outdegree, redistributing dangling mass uniformly. Proposed d = 0.85, stop at L1 change below 0.000001 or 50 rounds and report convergence. O(k(V + E)) time for k rounds plus sorting, O(V) additional space. Popular utilities can dominate. Test P's 4 → 3 importers, duplicate sites, a star, symmetry, dangling nodes and unit rank mass. Exclude this score from breakage claims.

## 3. Comparison and impact

### Match revisions

**Input** is base and head files, spans, declarations and file hashes. **Output** is unchanged, comment-only, modified signature/body, added, deleted, ambiguous and module edits.

```text
skip files with matching hashes under matching analysis settings
for each changed file pair
    align lines and map edited ranges on both sides to enclosing declarations
    compare path, qualified scope, kind and unique signatures first
    use normalized syntax fingerprint as additional rename evidence
    if ambiguous, preserve candidates for review
    classify differences from token and signature changes
retain unmatched base and head declarations and edits outside symbols
```

Use a bounded line longest common subsequence table for small pairs with m and n lines. Equal lines extend the diagonal by one, otherwise take the maximum of left and above. Backtrack to recover edits. O(mn) time and space per pair plus O(N) token processing and expected linear key indexing. Cap cells and fall back to hash and declaration comparison, marking coarse ranges. Use syntax-aware comparison, preserving literals and line-sensitive constructs. Comments such as compiler directives warrant review. Test helper replacement, rename collisions, nested changes, comment-only edits, empty files and a large divergent pair.

### Potential impact

**Input** is a hypothetical selection or matched edits. **Output** is versioned evidence paths, direct and indirect dependents, inferences, weak file candidates and omissions.

```text
for side in applicable snapshots
    select changed seeds present on side
    run reverse BFS on resolved CALLS, HANDLED_BY and applicable EXTENDS
    run again allowing inferred REQUESTS and applicable model links
    retain resolved paths independently of inferred alternatives
    run separate reverse runtime IMPORTS search for file-level context
    attach test callbacks to their files and coverage as separate evidence
merge by reviewed cross-version matches and retain side and site on every path
```

O(V + E) time and O(V) auxiliary space per side for a fixed number of multi-source passes, plus report size. A separate search for each of s seeds costs up to O(s(V + E)). Use that only on demand for per-seed explanations. Direct means one hop. Never traverse containment to siblings. A file selection can seed its declarations and module dependencies explicitly. Dynamic loading can hide callers. Test every [expected distance](REFERENCE_FIXTURE.md), old-only S8, inferred U, unlinked L, caps and competing inferred shortcuts.

## 4. Local retrieval and test intelligence

### Search and evidence packing

**Input** is a query, local token index, filenames, qualified symbols and selected graph. **Output** is ranked evidence and an optional approved excerpt set.

```text
tokenize source and index term frequencies by local block
look up exact symbols, filename matches and unique query terms
score each block by sum of log(1 + occurrence count) over matching terms
expand neighbors of strong hits to a bounded depth
order by exact symbol, filename match, term score, proximity, path and offset
merge overlapping spans, remove duplicates and pack whole approved excerpts within budget
```

Build O(N) expected time and space for N tokens. With P postings visited and C candidates, O(P + V + E + C log C) worst query time plus excerpt tokenization and O(C + V) working space. Unreachable distance sorts last. Preserve exact question for cache identity. No hidden embedding calls. Keyword bias and incomplete graphs can omit evidence. Test aliases, punctuation, repeated blocks, ties, empty input, unknown IDs and instruction-inclusive budget boundaries.

### Test evidence and priority

**Input** is Jest/Vitest registrations and file conventions, changed ranges, reverse paths and optional per-test manifest. **Output** is an ordered checklist with reasons, version and historical flags.

```text
identify test files and attribute named or inline callbacks
validate snapshot, test path, source path, runner and covered ranges
for each test with evidence choose its strongest tier
    1 matching per-test coverage intersects selected symbol
    2 direct resolved call
    3 indirect resolved path
    4 inferred or file-only path
order by tier, shortest applicable path then normalized file path
separate absent head tests and list unmatched tests without a false safety claim
```

Use one-based inclusive line ranges for imported coverage. Convert to comparable sorted intervals. With R coverage intervals and D changed ranges, group by file, sort and merge overlapping changed ranges, then binary search for each coverage interval. O((R + D) log(R + D) + V + E + T log T) time for T tests, O(R + D + V + T) extra space for tier membership. Enumerating every intersecting pair adds output cost. Use infinity for missing static distance. Compare coverage history only on mapped declarations, retaining each run ID. Aggregate coverage cannot identify a test. Flag stale data, use the base for deletions and recommend the full suite for missing evidence, dependency/config edits and final verification. Test all fixture orders, boundary intersections and unmatched revisions.

## 5. Quality, reports and optional indexing

| Method and use | Input → pseudocode → output | Time / space | Limitation and test |
|---|---|---|---|
| Complexity | Function AST → start at 1, add 1 for each if, loop, non-default case, catch and ternary, stop at nested function boundaries → branch score | O(A) / O(A) worst stack across one walk | No extra points for else, default, logical operators or optional chaining. Test nested functions and P's score of 2. |
| Size and coupling | File bytes and spans → count UTF-8 bytes, inclusive function lines and unique incoming/outgoing runtime modules excluding self → size and fan-in/out | O(N + E) / O(V + E) | Includes blank lines in spans. Flag >50 lines as a proposed review threshold. Test 50 vs 51, multiple sites and type-only edges. |
| Unused candidates | Exports and references → mark resolved consumers and known entry points, list remaining exports with uncertainty → review list | O(V + E) / O(V) | Framework and dynamic use may be missed. Test unusedLabel and an entry point. |
| Duplicate candidates | Tokens → drop trivia, preserve identifiers and literals, bucket fixed 40-token windows, verify token equality across nonoverlapping sites → candidate blocks | O(N + K) expected / O(N + K) for fixed windows and K candidate comparisons stored | Repetition can make K quadratic. Cap and mark partial. Test 39 vs 40 tokens, collisions and overlapping windows. |
| Structural reports | Selected evidence → order sections and sites, escape untrusted content and emit snapshot, mode, metrics and warnings → Markdown, diagram text or print view | O(J log J + B) / O(J + B) for J records and B output bytes | Summaries inherit missing evidence. Check deterministic exports, hostile labels and missing source. |
| Optional incremental refresh | File digests → invalidate changed files and reverse closure on old and new indexes, rebuild affected links or fully rebuild on settings change → refreshed graph | O(N + V + E) plus reanalysis / O(V + E) plus compiler | Alias or global changes can affect unrelated files. Require equality with clean rebuilds on add, rename and delete. |

Use explicit observations and review prompts in place of a composite maintainability score. Future extensions need their own methods and evaluation before adoption. [Evaluation protocol](TESTING.md)

## Phase 5 implementation notes

See the [engine](SEMANTIC_ANALYSIS.md). For F files, A nodes and R emitted sites, path sorting costs O(F log F). The structural walk is O(A) excluding compiler queries and text extraction. Module lookups cache by importer and specifier. Conflicting barrel checks also enumerate the exported names of each star source. Mount chains stop at 32 steps. Exact request matches use method/path buckets. Grouped symbol, reference and file indexes take expected O(S + R) time and space for S declarations, excluding string lengths. A target lookup returns its existing bucket. Position lookup scans one file and text filtering scans the symbol list. Compiler inference, nested type expansion, structured cloning and storage can dominate. AST and declaration caps do not bound compiler peak memory.

## Phase 6 · implemented graph rules

[Construction](../src/analysis/graph/build.ts) assigns dense offsets, groups edges by ordered endpoints, relation and layer, and retains distinct file spans. Degree counts use grouped edges. Re-exports retain immediate file dependencies and export evidence. Structural containment stays separate from runtime calls. Type edges include explicit type-only bindings, interface or alias targets and implements. A registered named test callback's direct call can add inferred TESTS evidence. Express handler binding uses the written registration, Next handlers use convention. Request matches and Prisma READS_FROM or WRITES_TO are inferred. Model keys group written delegate names within a snapshot. Missing targets remain diagnostics. External libraries have no project vertices.

[Traversal](../src/analysis/graph/network.ts) uses edge-index buckets in each direction. BFS first discovery yields shortest unweighted distances. Store one predecessor per reachable node. DFS uses an explicit stack and its depth bound follows first visitation. Iterative Tarjan uses separate DFS frames and active membership. Reverse component emission gives a source-first order for the condensed DAG. Self-loops count. Construction and traversal are expected O(V + E + S) including S evidence sites for construction. Queries reuse the last filtered projection.

The implemented PageRank replaces the proposed stopping rule above. Runtime file imports vote once per distinct target, including test files. Damping 0.85, uniform dangling redistribution, L1 change below 1e-9 or 80 rounds. Store convergence and iteration count. Rank ties follow stable file order. O(k(F + I) + F log F) after indexing for F files and I import edges. No ranking is a probability of failure.

## Phase 7 · Display projections

[Scene construction](../src/analysis/graph/scene.ts) projects before traversal. Architecture groups by parent directory above 20 files. Directory expansion exposes files, module expansion exposes declarations. API and test projections include incident neighbors. Function view includes callable and class declarations. Grouped edges retain the relationship, layer and original edge IDs. A path through a group can join different members. Use All for vertex-level paths.

BFS runs on the selected projection before the 300-node and 600-link rendering limits. A selected node, destination, shortest path and neighborhood receive priority. Search spans the full snapshot. An over-limit path can extend beyond the canvas. Phase 6 data remains intact. Linear projection and traversal precede optional edge sorting, then Dagre lays out visible connected components separately. Card and label rectangles are checked for collisions. Crowded labels are suppressed with evidence still available in the list. Edge crossings remain possible.
