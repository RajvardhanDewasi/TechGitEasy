# PaperTrade · reference repository

**Hand-authored expectations, Phase 0.** This is a specification for two small, synthetic snapshots of a virtual stock trading app. These historical records are exclusively test inputs. No production route mounts them. No production resolver has been scored. Freeze these labels before implementing the resolver. Any correction needs a reason, a review of affected expectations and a fixture version change. Never derive the expected graph from analyzer output.

## Historical fixture · Phase 2D–2H

[Source and declarations](../tests/fixtures/legacy/sample/repository.ts) extend the smaller [fixture projection](../tests/fixtures/legacy/sample/projection.ts) with the cycle, missing import, label test and old fee test. Use revision plus reviewed key for UI selection. The portfolio calculation is `value`, the alias caller `summary` and its file `f-summary`. File IDs and declaration IDs remain distinct. The click target of S7 is the call site in A or B, while the declared function starts at P2.

A includes 15 files. B includes 14. Only P and S change, O disappears and no files are added. The added declaration is inside P. Display GET /portfolio alone. The session guard does not imply a login endpoint. The UI has no coverage manifest, no declared class and no explicit external package import. These cases remain empty. The optional coverage examples below stay separate from this demo. Overview counts nonblank lines and the function, component and test declarations listed here. A nested JSX helper and ambient declarations are outside the inventory.

## Contract for the fixture

Use LF, UTF-8, one-based lines, a single top-level declaration per indicated span, blank lines for gaps. Use ES named imports with relative paths and no extensions, except where specified. All paths are relative to the root. File codes and short names are paper labels. Actual IDs include the snapshot and location. A is the base, B the head. Both are independent, immutable manifests. Keep test files as inert text in the demo.

| ID | File | Exported declarations and behavior in A |
|---|---|---|
| P | src/domain/portfolio.ts | `calculatePortfolioValue` 2–5 guards empty positions at 3 and returns units × price at 4. `describePosition` 7 formats a label. `unusedLabel` 9 returns a constant. `legacyFee` 11 returns a fixed simulated fee. |
| M | src/data/position.ts | Model `Position` at 1. `loadPosition` 3–5 uses the literal `prisma.position.findFirst` at 4 with a supplied ambient client declaration. No live database. |
| S | src/services/summary.ts | `getSummary` 5–9 reads a position at 6, calculates value at 7 and subtracts the fee at 8. |
| H | src/auth/login.ts | `requireUser` 1–4 rejects a missing session at 2 and returns an ID at 3. |
| C | src/api/controller.ts | `portfolioController` 4–7 checks the session at 5 and returns the summary at 6. |
| R | src/api/routes.ts | Literal Express app registration at 4 for `GET /portfolio` with the imported handler. No router prefix. |
| U | src/ui/PortfolioCard.tsx | `PortfolioCard` 2–6 is a React component with a literal GET fetch at 4 inside its body and JSX at 5. Structural fixture only. |
| X | src/watch/left.ts | `left` 3–5 calls `right` at 4. |
| Y | src/watch/right.ts | `right` 3–5 calls `left` at 4. Deliberately isolated cycle, never invoked. |
| D | src/plugins/quote.ts | `dispatch` 3–6 calls missing `quote` at 4 and a computed registry entry at 5. |
| T | tests/portfolio.test.ts | `checkValue` 3–5 checks fractional output at 4. |
| I | tests/summary.test.ts | `checkSummary` 3–5 exercises the service at 4. |
| Z | tests/label.test.ts | `checkLabel` 3–5 exercises only the sibling formatter at 4. |
| L | tests/login.test.ts | `checkLogin` 3–5 exercises authentication at 4. |
| O | tests/fee.test.ts | `checkFee` 3–5 exercises the obsolete helper at 4. |

In each test file use one named local callback as the second argument to a global Vitest `test` registration at 7. Call the subject once inside the callback. No import for the globals. Use an adjacent assertion without project calls. The React automatic JSX runtime adds no written import. R uses a supplied ambient Express app declaration. Count source-level project edges only. Keep library and framework syntax in a separate projection. Ignore generated declarations and ambient stubs in the project counts.

**B edits only**

- P4 rounds the raw product by calling the new exported `roundCents` at P13. Use integer hundredths rounding for this example. P11 becomes blank. A raw value of 1.234 becomes 1.23 in B. Keep P2–5 as the function span. This is an illustrative input, with no claim about financial accuracy.
- S2 drops the fee import binding, S8 returns value unchanged. Keep the alias and S7 call. Delete O entirely. Retain T's original expectation to make the comparison inspectable. Do not claim a failure until a trusted run.
- Expect modified `calculatePortfolioValue` and `getSummary`, deleted `legacyFee` and `checkFee`, added `roundCents`. The import edit is also a module edit. Never equate the old and new helpers. Other file hashes are unchanged.

## File graph

Read each row left to right. Every row is one resolved `IMPORTS` edge with the indicated line. A comma in the binding column means multiple bindings in one statement. “Both” means score the edge separately in each version.

| From | To | Line | Versions | Bindings |
|---|---|---:|---|---|
| S | M | 1 | Both | loadPosition |
| S | P | 2 | Both | calculatePortfolioValue as valueOf, legacyFee in A only |
| C | H | 1 | Both | requireUser |
| C | S | 2 | Both | getSummary |
| R | C | 1 | Both | portfolioController |
| X | Y | 1 | Both | right |
| Y | X | 1 | Both | left |
| T | P | 1 | Both | calculatePortfolioValue as total |
| I | S | 1 | Both | getSummary |
| Z | P | 1 | Both | describePosition |
| L | H | 1 | Both | requireUser |
| O | P | 1 | A | legacyFee |

A has 15 files and 12 internal import edges. B has 14 and 11. U has no project import. D has no resolved import. The only nontrivial strongly connected component in each file graph is {X, Y}. Collapsing it leaves a directed acyclic graph. P has four distinct importing files in A and three in B.

## Function graph

These are the complete resolved internal `CALLS` triples and supporting lines. The two aliases must resolve to the same declaration **within** their snapshot.

| Caller | Callee | Site | Versions |
|---|---|---|---|
| getSummary | loadPosition | S6 | Both |
| getSummary | calculatePortfolioValue | S7 | Both |
| getSummary | legacyFee | S8 | A |
| portfolioController | requireUser | C5 | Both |
| portfolioController | getSummary | C6 | Both |
| left | right | X4 | Both |
| right | left | Y4 | Both |
| checkValue | calculatePortfolioValue | T4 | Both |
| checkSummary | getSummary | I4 | Both |
| checkLabel | describePosition | Z4 | Both |
| checkLogin | requireUser | L4 | Both |
| checkFee | legacyFee | O4 | A |
| calculatePortfolioValue | roundCents | P4 | B |

Expect 12 internal calls in A and 11 in B. The only nontrivial call component is {left, right}. Registration does not imply a direct call from R to the controller. A direct caller can itself be a test callback.

### Other relationships and exclusions

| Evidence | Relationship | Expected treatment |
|---|---|---|
| File inventory above | File DEFINES each listed declaration, including each local test callback. EXPORTS each listed production function and Position. R defines the route. | Resolved by the stated declaration spans. No test exports. Directory membership follows each path prefix. |
| R4 | GET /portfolio HANDLED_BY portfolioController | Resolved registration |
| U4 | PortfolioCard REQUESTS GET /portfolio | Inferred by literal method and path. A different API base could invalidate it. |
| M4 | loadPosition READS_FROM Position | Inferred by ORM pattern. No write. |
| Test registration at 7 plus corresponding call at 4 | T, I, Z, L and A-only O each TESTS its callback's direct target | Derived static link. Keep callback and call site. Do not double-count it as another call. |
| Optional manifest A, Vitest | T COVERS calculatePortfolioValue at P3–4, O COVERS legacyFee at P11 | Two synthetic, per-test records to exercise the observed evidence class. Use A's exact identity. No coverage for I, Z or L is supplied. |
| D1 | Named import `quote` from `./missing` | Unresolved import. No invented target file. |
| D4 and D5 | `quote` and computed `registry[key]` calls | Two unresolved calls, reasons missing binding and dynamic dispatch. No guessed path to P. |

Keep these three diagnostics in each version. Absence of type packages must not turn them into additional project edges. Isolate extra compiler messages from these three scored resolution diagnostics. `unusedLabel` is an unused-export candidate. The complexity of `calculatePortfolioValue` is 2 in both versions under the [counting rule](ALGORITHMS.md). The formatter has complexity 1.

## Expected impact and tests

Distances count semantic edges in reverse, with the changed declaration at zero. Attribute a test callback to its file without adding a hop. Coverage affects rank separately. Do not cross containment, imports or an inferred edge during the resolved pass.

| Seed | Direct, distance 1 | Further resolved dependents by distance | Additional inferred |
|---|---|---|---|
| calculatePortfolioValue, A or B | getSummary, checkValue | 2 portfolioController and checkSummary, 3 GET /portfolio | 4 PortfolioCard |
| legacyFee, A only | getSummary, checkFee | 2 portfolioController and checkSummary, 3 GET /portfolio | 4 PortfolioCard |
| roundCents, B only | calculatePortfolioValue | 2 getSummary and checkValue, 3 portfolioController and checkSummary, 4 GET /portfolio | 5 PortfolioCard |
| getSummary, A or B | portfolioController, checkSummary | 2 GET /portfolio | 3 PortfolioCard |
| checkFee, A only | none | none | none |
| left, either | right | none | none |

For the first row open S7 → P2–5, C6 → S5–9, R4 → C4–7 and U4 → R4. Include T4 and I4 as test evidence. Neither `requireUser` nor `loadPosition` is a caller of the changed calculation. No semantic path includes `describePosition`, Z, L or O. File-only traversal from P in A reaches S, T, Z, O, C, I and R. It explains why a file-only strategy can recommend extra tests and miss the inferred UI link.

| Scenario | Expected recommendation order and exclusions |
|---|---|
| A calculation, no manifest | T direct, I indirect, then O and Z in the weak import group by path. L has no link. |
| A calculation, matching manifest | T first by covered range, I indirect, then O and Z by import only. O's P11 evidence misses P2–5. |
| A fee deletion viewed from base | O first by coverage or direct call, I indirect, then Z and T by file path. O is historical and cannot be run on B. |
| B calculation with A manifest | Both records stale for B. T direct, I indirect, Z import only. No O. |
| Whole A → B comparison | Traverse each applicable seed on its own side. Show old S8 and O4 only in A, new P4 only in B. Union includes the changed symbols, controller, route, T, I and inferred U. I directly calls changed getSummary. O is historical only. Z is weak, L unlinked. |

For the comparison present separate base and head rankings, then a runnable B checklist. With no matching B coverage, T and I are both direct and sort T then I by path, followed by Z. Recommend the full suite for final verification. An absent path cannot certify safety.

Repeat with a comment-only edit to P, a conflicting same-named function in an unrelated file, a truncated traversal and a mismatched coverage hash as **separate** variants. Their edges must never alter the frozen A/B expectations.
