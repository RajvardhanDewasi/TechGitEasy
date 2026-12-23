# Design system · follow the evidence

**Direction for Phase 2 onward.** TechGitEasy should feel like a precise code review workspace. The visual signature is a thin branching line joining a symbol to a framed source location. Reuse it in the wordmark, selected path and evidence gutter. Keep ornament out of the editor. Start in graphite dark mode and provide an equivalent light theme.

## Color and typography

Use semantic tokens. Colors below are proposed sRGB values. Check rendered contrast, focus, selection overlays and disabled states in both themes before release.

| Role | Dark | Light | Meaning |
|---|---|---|---|
| Canvas | `#101317` | `#F7F8FA` | Workspace background |
| Surface | `#191E25` | `#FFFFFF` | Tree, inspector, menu |
| Raised | `#242B35` | `#EDF1F6` | Hover or selected row background |
| Divider | `#363F4C` | `#D3DAE4` | Decorative separators only |
| Control outline | `#8190A4` | `#64748B` | Interactive boundaries |
| Text | `#F1F4F8` | `#17202D` | Body, titles, code |
| Secondary text | `#B2BECD` | `#475569` | Locations and metadata |
| Accent and focus | `#79B8FF` | `#1556AB` | Action, selected reference |
| Observed | `#63D6BA` | `#086854` | Matching coverage |
| Inferred or partial | `#F3C574` | `#804A00` | Assumption, warning |
| Error | `#FF9298` | `#A61E33` | Rejected input or failed operation |

On filled accent actions use the dark canvas as text in dark mode and white in light mode. Give every status text and a distinctive shape or line pattern. Keep directory and file icons quiet. Use a local system sans stack including Segoe UI and a monospace stack including Cascadia Mono and Consolas. No remote font dependency.

| Use | Size / line height | Weight |
|---|---|---|
| Public headline | 32 / 40 px, 26 / 34 compact | 650 |
| Workspace view title | 20 / 28 px | 600 |
| Section or panel label | 14 / 20 px | 600 |
| Controls and body | 14 / 20 px | 400–500 |
| Code, versions and paths | 13 / 20 px, user zoomable | 400 |
| Secondary metadata | 12 / 18 px | 400 |

Use rem equivalents. Space on a 4 px grid with 4, 8, 12, 16, 24, 32 and 48 px steps. Aim for 32 px tree rows, 36 px controls and 44 px primary touch targets. Use 1 px separators, 4–6 px radii and modest shadows for floating menus only. Reserve accent for one main action and the active evidence path.

## Navigation and page economy

| Surface | What belongs there |
|---|---|
| Public home | Concise problem, sample walkthrough and **Try PaperTrade**. Features can be an anchored section. A documentation page explains supported syntax. Link privacy and terms. Show login only when available. |
| Dashboard | Recent local saves, optional cloud summaries marked “Reimport required”, sample and import entry. No decorative statistics. |
| Import | One view for sample, local ZIP and public GitHub. Show destinations, limits, cancel and exclusions before analysis. |
| Repository workspace | Overview, Explore, Impact, Tests, Quality, Assistant and Reports. Explore switches between architecture, directory, dependencies, functions, API and source. Documentation generation lives in Reports. |
| Settings | Theme, shortcuts, local retention, session, optional AI eligibility and separate data deletion actions. |

Public and app layouts are distinct. Inside the app keep a compact top bar with workspace name, revision, analysis mode and local/cloud state. Use a resizable 248 px navigation tree, flexible center and 320 px evidence inspector. Give splitters accessible names, arrow adjustments and a reset. Collapse panels before obscuring the main action. Keep a persistent status area for current stage and unresolved count. Store only UI preferences by default.

- **≥1200 px** shows all panels. **768–1199 px** uses a toggleable inspector and collapsible tree. **Below 768 px** shows one panel at a time with a back stack and list-first results. Keep the active file and path when changing views.
- At 320 CSS px and 200% zoom maintain available actions and reflow prose. Confine horizontal scrolling to code or graph regions. Offer a plain read-only source view when advanced editor support is unavailable.
- Proposed keyboard map includes Ctrl/Cmd+K for a command palette with a visible button, arrows for tree navigation, Enter for open, Escape for dismiss and a visible return-to-path action. Respect editing contexts, browser shortcuts and platform conventions. List alternatives for every shortcut.

## Components and states

**Graph.** Draw arrows from consumer to dependency. The inspector heading explicitly names the perspective, for example “Callers of calculatePortfolioValue”. A resolved edge is solid, an inference dashed with an assumption label, observed coverage double with a test marker. Unresolved expressions appear in a diagnostics list with a source link. Never invent a node. Include a persistent legend, incoming/outgoing toggle, search, grouping, focus, zoom, pan, fit, minimap and export. Initially display at most 300 nodes including group nodes. Keep the full graph in the worker. Show visible and total counts and disclose traversal limits separately.

**Evidence list.** Every graph action has a keyboard and text equivalent. Rows show symbol, role, distance, evidence label, file and line. Expand to ordered steps with source links and version. Selecting S7 opens that call with its target in the inspector. Preserve selection while filtering or explain that a filter hid it. Use “Potentially affected” and “No path found”. Avoid certainty about failures or safety.

**Source.** Read-only editor with filename tabs, breadcrumbs, line numbers, syntax coloring and a non-color gutter marker. Highlight the exact span and expose a “Return to graph” action. Use local models, no execution or remote resolution. Offer line wrapping, text selection, keyboard exit from editor focus and plain text fallback. Distinguish base from head in words, plus addition and deletion signs.

**Tests and assistant.** Show priority reason, coverage revision and stale status before numeric rank. Separate historical tests from runnable ones. Keep a full-suite reminder. In the assistant expose excerpt IDs, source lines, provider notice and available budget before submission. Local-only sessions offer local search. Present model text beside navigable evidence and distinguish it from computed facts.

| State | Display and recovery |
|---|---|
| First visit | “Open the sample” and “Choose a ZIP”, plus local privacy notice |
| Loading | Named stage, completed and known total, accessible cancel. Use indeterminate progress when total is unknown. |
| No matches | Show active filters and clear action. Say whether analysis was partial. |
| Cancelled | Confirm discarded work and offer restart or return to last ready snapshot. |
| Partial or unsupported | Persistent scope notice, counts, reasons and supported next step such as syntax-only analysis |
| Error or quota | Plain-language cause, affected action and recovery. Keep existing evidence. Show reset time when known. |
| Destructive action | Name the local copy or cloud project, affected revisions and surviving data. Require confirmation and restore focus. |

## Accessibility and motion checks

Target [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/). Require at least 4.5:1 normal text, 3:1 large text and meaningful non-text boundaries. Use a 2 px visible focus outline with offset, semantic landmarks, headings, skip links, labeled icon buttons, dialog focus containment and return. Announce stage changes and failures through appropriate live regions without reading every file. Test keyboard-only and screen-reader navigation, forced colors, zoom and both themes.

Use 120–180 ms opacity or color transitions for menus and selection. Avoid auto-panning on every update. Honor reduced motion by removing transitions, animated layout and smooth scrolling. Prefer CSS. Add Motion only if a measured interaction requires it. Every control must work in its released phase.
