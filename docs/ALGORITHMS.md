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

### Phase 9 revision matching

[Compare](../src/analysis/impact/compare.ts) checks distinct revisions of one imported repository. Match paths first and skip identical hashes. Accept a moved file only for a unique unmatched hash on both sides. Multiple candidates remain ambiguous. A move with edits may appear as deletion plus addition.

For changed JS and TS files, parse locally and index AST nodes by the exact half-open Phase 5 declaration ranges. Compare serialized syntax kinds, tree boundaries and leaf tokens. This preserves literals and line-sensitive parsing. Compare the declaration header before the body, including export flags and modifiers. Match unique qualified name and kind within a file pair. Infer a possible rename only when the name-masked tree is unique in the same qualified scope on both sides. These are structural matches and cannot prove intent. Overloads and collisions require review. Parameter edits belong to their enclosing signature. Nested edits can also change an enclosing declaration.

Identical shapes with changed raw text are trivia. Whitespace-normalized equality is labeled formatting. Other trivia is comment-only. Compiler directive markers force module review. Module comparisons retain tokens outside declarations. Unsupported files remain file changes. Monaco performs a separate side-by-side visual diff with a 1.8 second computation budget. Structural findings do not depend on line alignment. Work scales with source size plus the summed sizes of declaration subtrees and their fingerprints. Deep nesting repeats subtree work. Existing import limits apply.

### Reverse impact traversal

[Trace](../src/analysis/impact/trace.ts) runs on the full Phase 6 graph per revision. A selected file seeds its declarations and module. A class includes members. A symbol never propagates through containment. A separate file pass starts at the owning file. Added seeds belong to the head and deleted seeds to the base. The combined view uses the nearest changed seed, with ties settled by seed and edge order. Trace one change to inspect its individual reach, including changed callers. Ambiguous pairs are withheld. Trivial edits have no traversal seeds.

Use a visited set and queue per pass. Walk incoming CALLS, EXTENDS, IMPLEMENTS, HANDLED_BY, REQUESTS and data links as allowed by layer. Start with runtime only, then runtime plus inference and runtime plus types separately. Retain a weaker alternative only if the resolved path is missing or longer. Repeat separately for runtime and type-inclusive IMPORTS. Paths requiring both type and inferred edges are excluded. Every saved edge index reconstructs a source site in that revision. A test-file callback is attributed to its file without a further hop. Import-only tests remain weak candidates. Database links from reached owners are context and never imply a write occurred. Unresolved sites never supply traversal edges.

Depth is 1–12. Cutting off an unseen dependent produces a warning. A fixed number of passes costs O(V + E + VD) time and space including copied paths at depth D. The canvas shows the inspected path and up to 24 other filtered paths. The table and exports use the complete bounded result.

### Review priority

These rules order human inspection. They have no calibrated failure probabilities.

| Priority | Rule in order for the selected change |
|---|---|
| Unknown | Ambiguous or unsupported seed. Also used for incomplete evidence without any findings when no stronger rule applies. |
| Critical | Exported signature change, deletion or rename with at least two resolved semantic dependents for that seed. |
| High | Other signature changes, deletions or renames, a resolved public or API dependent, or at least five resolved dependents for one seed. |
| Medium | Other resolved internal dependents. |
| Low | Remaining results, including weak evidence alone. |

Each path has its own reason. Direct runtime dependents of a Critical contract inherit Critical. Other direct contract dependents and public or API dependents are High. Internal direct dependents are Medium and indirect internal paths are Low. Inferred, type and import evidence are Low. Unresolved sites have Unknown priority. The two- and five-dependent thresholds are transparent review heuristics. Test prioritization remains a later phase.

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
| Size and coupling | File bytes and spans → count UTF-8 bytes, inclusive function lines and unique incoming/outgoing runtime modules excluding self → size and fan-in/out | O(N + E) / O(V + E) | Includes blank lines in spans. Flag >50 function lines by default. Test 50 vs 51, multiple sites and type-only edges. |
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

The map worker caches one snapshot projection keyed by view, expanded groups, node kind, relationship and cycle filter. Selection, depth and direction reuse that topology with fresh highlight state. Hiding isolated nodes uses incidence in the filtered projection before rendering limits. It preserves selected and path nodes. This filter says nothing about unused code. Isolated cards bypass Dagre and pack into rows sized by the square root of the visible count. Forward edges crossing multiple ranks use intermediate Dagre points unless an endpoint was dragged. Fit and export account for return arcs. Auto labels prioritize direct connections and paths above 16 visible links. The underlying analysis is unchanged.

## Phase 10 local evidence

Rank graph records with BM25 (k1 = 1.2, b = 0.75), boosting explicit selection and matching names or paths. Break ties by graph index. Expand the seed with incident edges, semantic references, highly linked modules for onboarding and up to five depth-five impact results for change or test questions. Emit at most ten file-line pairs with local IDs. The worker scans records and relationships and sorts positive hits in O(h log h) for h hits. Ranking is a retrieval heuristic, never a confidence or correctness score. For the separate reviewed sample, accept only citations in the submitted set. Insufficient evidence is an explicit outcome.

## Phase 11 · Review rules (q11.0)

- Count implementations only. Complexity starts at one and adds one per if, loop, non-default case, catch and conditional expression. A nested callable resets both counters. Nesting is the maximum number of enclosing decisions including the current one, counting switch instead of its cases. Else-if adds another level. Parameters count syntactic entries, including rest or destructuring as one each.
- Function lines span the declaration anchor inclusively. File lines use TypeScript line starts, including an empty final line after a newline. Bytes use UTF-8. Comment density divides distinct physical lines touched by scanner comments by all lines, including inline and multiline comments. Repository density uses summed counts. Lexical scanning can misread regex, JSX or interpolated template boundaries.
- Incoming and outgoing counts use distinct runtime IMPORTS neighbours without self. Coupling is the union size. Cohesion proxy shows same-file resolved runtime CALLS edges divided by all such outgoing edges, undefined with zero calls. Multiple sites on one edge count once. Each cyclic runtime import SCC member links to one internal edge and reports group size.
- Strict greater-than defaults are complexity 10, nesting 4, parameters 5, function lines 50, file lines 500 and coupling 12. High indicates complexity, depth or an import cycle. Low marks unused candidates. Other rules are Medium. These are review priorities. Thresholds are adjustable from 0 to 1,000,000. Hotspots order files by finding count then coupling. Complexity bins are fixed independently of limits.
- In semantic mode flag zero known consumers among resolved references, calls, imports and routes for named functions, arrows, classes and simple variables/constants. Omit defaults, recognized roles, ambient declarations, declaration files and common Next entry exports. Imports alone can suppress a candidate. Framework, public API, dynamic access and incomplete resolution can hide usage. Unreachable candidates identify the first non-function, non-interface, non-type-alias statement after a direct return, throw, break or continue in one statement list. No general control-flow proof.
- Duplicate windows intern exact token text without trivia. Compare 40 consecutive tokens against the first site in a hash bucket and require non-overlap and exact equality. Advance 40 after a match. Bound indexing at 200,000 tokens and 500 pairs. Collisions can suppress matches. Stop adding unreachable candidates once combined observations reach 2,000. Expose limits or skipped collisions in the status. Counts and graph joins take linear expected work in AST size and graph records plus at most 40 operations per window for hashing and another 40 for verification. Storage grows with functions, edges, bounded tokens and findings. Reports contain all findings regardless of dashboard filters.

## Phase 12 · Implemented selection rules

1. Reuse the declaration work list and checker. Filename conventions, including .test, .spec and __tests__, identify candidates. Recognize describe, test and it via named or namespace imports from vitest or @jest/globals, or unshadowed globals in candidates. A registration with a resolved implementation in a clean registration file is a static definition. Suites do not count as cases. Skip and todo are excluded, including directly nested skipped suite callbacks. Parameterized generators, dynamic wrappers, setup, runner filters and actual execution are outside this static model. Global syntax alone cannot distinguish Jest from Vitest.
2. Run the Phase 9 trace for a component or for changed declarations independently on each side. Ignore type-only paths. Registration attributes a callback to its test file at zero additional cost. Record paths from seed outward, retaining edge direction, layer and a source site per hop. Include compiler-resolved callback references to selected symbols. Partial or depth-limited traces retain warnings.
3. Use only [matching per-test records](TEST_INTELLIGENCE.md) for promotion. Group selected non-file spans by path, sort by first line and build prefix maxima of last lines. Binary-search the last start at or before the reported end. Its prefix maximum must reach the reported start. The generic file fallback seed cannot promote a sibling declaration. Line granularity cannot separate two declarations sharing a line.
4. Keep the best tier per active test file. High prioritizes a matching reported range first, then a direct resolved reference or one-hop runtime callback. Medium covers longer runtime callback paths. Low covers file imports, inferred paths or evidence outside a confirmed callback. Unknown keeps unlinked or inactive candidates visible without selecting them. Sort by tier, distance then path. Missing static distance sorts last within a tier. Checklists include Low and urge full-suite verification. Historical rows never become runnable by matching a name.
5. Potential gaps are non-test modules outside forward runtime import reach of active test files, excluding modules with matching per-test hits. This can miss untested logic in an imported module. Aggregate data does not change the static selection.

The earlier complexity bound applies to indexed coverage and graph traversal with bounded depth. Add the size of emitted callback-to-file joins and reference evidence. Selection is a review order, never a safety guarantee.

## Phase 14 · Workspace extensions

See [comparison and incremental rules](ADVANCED_TOOLS.md). Reverse invalidation takes linear time in files and import/export records using a growing visited set. Reuse never substitutes old graph endpoints for fresh bindings. Architecture comparison matches indexed identities before comparing values. Static flow tracks visited nodes on the selected path, so a cycle terminates that branch without excluding other paths.
