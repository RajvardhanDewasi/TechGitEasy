# Design system · identity and evidence

**Workspace and public design system.** Run `npm run dev`, then open the [development showcase](http://localhost:3000/design-system). Choose a section, search with Ctrl/Cmd+K, or use the compact menu on small screens. The route and its homepage link are development-only. Static graph examples and all sample states are for design review. The [public home](http://localhost:3000) uses the same components and tokens. The [guest workspace](http://localhost:3000/workspace) uses a separate, compact shell.

## Identity

**TechGitEasy**
Understand your codebase.
Before you change it.

Explore repository architecture, trace dependencies and understand the impact of every code change.

Use the horizontal [logo component](../src/components/logo.tsx) when space permits. The crossbar and stem form a T. Two hollow terminals and a branch suggest two distinct sites sharing a dependency. The diagonal cut on the bar follows the branch. Preserve the 40-unit construction square, leave at least a terminal diameter of clearance and use the compact version for icons. Avoid stretched marks, extra glow, recolored letters or changed capitalization.

The downloadable [mark](../public/brand/mark.svg), [horizontal lockup](../public/brand/horizontal.svg), [wordmark](../public/brand/wordmark.svg), [compact](../public/brand/compact.svg), [monochrome](../public/brand/monochrome.svg) and [favicon](../src/app/icon.svg) use vector geometry. Standalone wordmarks have outlined letters. The UI uses live text for the name. SVG assets adapt to the viewing device where applicable. The React component follows the application's selected theme.

### Two complementary experiences

- The public site pairs a concise headline with a live sample graph. Preserve broad spacing around the graph and keep the action and current selection visible.
- The application should prioritize legibility, keyboard movement and stable panel positions. Keep decorative treatments out of the code and evidence surfaces. Use compact rows, clear hierarchy and expandable details. The current sandbox stays separate from the workspace.
- Design study included [Linear](https://linear.app/), [Vercel](https://vercel.com/), [Raycast](https://www.raycast.com/) and [Cursor](https://cursor.com/) for product storytelling and keyboard access. See [GitHub Primer](https://primer.style/product/), [VS Code](https://code.visualstudio.com/docs/getstarted/userinterface) and [React Flow accessibility](https://reactflow.dev/learn/advanced-use/accessibility) for workspace conventions. The logo, grid treatment and preview composition are original.

## Public landing page · Phase 2B

- The sticky header, hero, planned support strip, demonstrations and footer share a 1320 px maximum width. At 960 px and below, stack the hero, use a navigation sheet and replace the file rail with a labelled selector. Small phones expose theme controls in the sheet and footer.
- Use the [map geometry](../src/components/landing/map-layout.ts) with the [graph component](../src/components/landing/dependency-map.tsx). Switch coordinates at 490 px of **canvas** width. Keep the selected calculation at the top on narrow screens. The paths point from consumers toward dependencies. The brief light pulse travels back to the consumers.
- Fill the selection in emerald, outline direct callers in emerald and indirect callers in blue. Dashed marks indicate inference. Hover previews adjacent links. Click, tap, Enter or Space selects a node. Tab or arrow keys move through the controls. **List** exposes relationships in text. Open the summary for names and related tests. **Reset view** clears selection.
- The demo keeps one file selection across four tabs. The capability selector changes a single illustration. Simulating rounding shows a line diff, potential effects and their reasons. Each sample question offers source buttons that highlight a cited line. Preserve labels for prewritten content, inferred relationships and planned support.
- Use short entrances, transitions and a single path trace. Pause the graph animations when offscreen or when the document is hidden. Disable movement for reduced motion. Reserve space for deferred panels. Maintain a visible focus ring in both palettes.

## Color and typography

[Global tokens](../src/app/globals.css) feed Tailwind's inline theme and [component styles](../src/app/ui.css). Dark is the default even on light devices. Light and system are explicit preferences. The theme selection persists under `techgiteasy-theme`. The workspace also remembers the sidebar width under `techgiteasy-sidebar`. System follows changes to the OS preference. The early theme script sets the HTML attribute before the application hydrates.

| Role | Dark | Light |
|---|---|---|
| Background / surface | `#09090B` / `#101113` | `#FBFBFC` / `#F4F5F6` |
| Elevated / hover | `#17181B` / `#202124` | `#FFFFFF` / `#E7EAED` |
| Border / subtle | `#27292D` / `#1D1F22` | `#D4D7DB` / `#E4E6E9` |
| Foreground / secondary | `#FAFAFA` / `#A1A1AA` | `#101113` / `#50545D` |
| Quiet text / input boundary | `#91919B` / `#72747E` | `#60646D` / `#80838D` |
| Primary, success and focus / hover | `#34D399` / `#6EE7B7` | `#047050` / `#055C43` |
| Secondary accent | `#2DD4BF` | `#08675E` |
| Warning / error / information | `#FBBF24` / `#F87171` / `#60A5FA` | `#874500` / `#AE2536` / `#1D54AE` |
| Code editor / graph canvas | `#0D0E10` / `#101113` | `#F8F9FA` / `#F8FAFB` |

Reserve emerald for a primary action, active selection or meaningful status. Pair it with an icon or label. Dark quiet text is raised from the proposed `#85858F` to maintain small-text contrast on the hover surface. Thin dividers are decorative. Interactive outlines use the stronger input token. Use near-black on dark-theme filled actions and white on light-theme fills. Sidebar, secondary actions, popovers, sheets and overlays consume semantic tokens.

[Geist Sans and Geist Mono](https://github.com/vercel/geist-font) are served locally. Sizes below are rem-based equivalents at a 16 px root. Display and hero samples show the intended scale for later work.

| Style | Size and leading | Use |
|---|---|---|
| Display / hero | 36–72 px at 1.04 / 32–56 px at 1.08 | Public statements, restrained negative tracking |
| Page / section | 28–36 px at 1.16 / 22–26 px at 1.25 | Main hierarchy |
| Card / body | 16 px at 1.4 / 1.55 | Titles and prose |
| Support / navigation / labels | 14.8 px at 1.6 / 14 px at 1.45 | Descriptions, links and controls |
| Caption / shortcut / metadata | 12 px at 1.5 | Sans for captions, mono for keys and locations |
| Code | 13 px at 1.65 | Mono, scroll within the block |

Use a 4 px step, 1320 px outer container, 1024 px content target, prose measure of 66ch, 224 px preview sidebar, 68 px header and 360 px sheet. Preview navigation becomes a sheet at 960 px and below. Use 5, 8 and 12 px radii by scale. Separate sections with lines. Reserve elevation for raised controls, menus and dialogs. Stacking tokens order navigation, scrim, floating content and notifications.

## Component inventory

| Module | Implemented components |
|---|---|
| [Button](../src/components/ui/button.tsx) and [spinner](../src/components/ui/spinner.tsx) | Primary, secondary, outline, ghost, destructive, labeled icon, disabled and busy states |
| [Fields](../src/components/ui/fields.tsx) | Text, search, textarea, select, checkbox, switch and validation label/hint. Connect input and note by ID. |
| [Display](../src/components/ui/display.tsx) | Breadcrumbs, navigation and sidebar items, shortcut key, badges, indicators, initials avatar, table, separator, scroll area, disclosure, alert, progress, skeleton and empty/error states |
| [Interactive](../src/components/ui/interactive.tsx) | Tabs, dropdown, toast, tooltip, dialog, confirmation, popover, sheet and command palette |
| [Developer](../src/components/ui/developer.tsx) | File icon, repository ID, branch, commit, language, code block, clipboard action, analysis badge, relationship and source reference |
| [Graph](../src/components/graph.tsx) | Static labeled node and arrow examples only |

### Graph and motion

Directory, file, function, class, API endpoint, database, external package and test each have their own icon and paired color. Default nodes use a neutral boundary. Hover changes surface, selection adds an emerald outline, direct links use a solid boundary, indirect links a dotted one and changes an inset bar. Unresolved and inferred examples use labeled dashed borders in error and warning colors. Inactive examples retain legible text. An unresolved expression is a diagnostic, never a verified edge.

Show imports with a continuous arrow, calls with dots, requests with broad dashes, data access with alternating dashes and dots, coverage with short dashes and the selected path with a thicker stroke. Every sample has a relation label. These strokes identify relation families. In future views also include explicit evidence labels for certainty.

Use the shared ease curve and 120 ms for presses, tooltip fades, dropdown rises and selection, 180 ms for fades, dialog scale, tabs and theme colors, 240 ms for panel entry, and a 400 ms replayable fade and rise. Skeleton entry fades once. Rotation indicates pending work only. Reduced motion removes CSS animation and transitions, and blocks the Motion replay. Keep first render independent of device motion preferences.

## Guest workspace · Phase 2C

- The header action on the public site opens the workspace. The hero action still opens the in-page demo. The workspace logo and guest menu lead home.
- The [workspace layout](../src/app/workspace/workspace.css) uses a 56 px bar and a 248 px sidebar that collapses to a 64 px icon rail. The rail exposes tooltips and accessible labels. The navigation list scrolls independently, keeping Settings, Help and Guest Mode accessible. Emerald and `aria-current` mark the current destination.
- At 701–1023 px, the rail is the default unless the user chose another width. At 700 px and below, a left drawer replaces the persistent sidebar. The header keeps the current location, command trigger and guest menu. Theme controls are also in the drawer and Settings. Long source lines scroll inside the code block.
- Global navigation remains available to every guest. Selecting a repository tool without a repository opens a chooser. A selected sample exposes the branch and the repository name. Tool headings identify the demo. The interface separates evidence from unavailable capabilities.
- The [controls](../src/features/workspace/controls.tsx) reuse the Phase 2A dialog, sheet, badges and shortcut keys. The shared command component supports groups, icons, aliases, shortcut hints and empty results. Commands search available actions only. The guest menu offers appearance settings, keyboard help and a return to the home page.

| Input | Action |
|---|---|
| Ctrl/Cmd+K | Open the command palette |
| Ctrl/Cmd+B | Toggle the sidebar or open the mobile drawer |
| ? | Open the keyboard guide |
| Escape | Dismiss the active overlay |
| Up, Down and Enter | Move through and run matching commands |

Keep global shortcuts out of text fields, editors, menus and active dialogs. Restore focus when an overlay closes. Respect reduced motion for sidebar, tooltip, drawer, menu and dialog transitions.

## Demonstration surfaces · Phases 2D–2H

[Tool styles](../src/app/workspace/tools.css) extend the shared graphite, emerald and language tokens. Repository and analytical pages use fluid content grids. Code and architecture occupy the full main region. At narrow widths evidence panels move below the graph. The code explorer uses one pane at a time through 760 px. Editor separators accept pointer dragging, keyboard arrows and double-click reset. The line input accepts Enter.

Use List view for keyboard inspection. Pick a symbol, examine its incoming and outgoing evidence, follow source links and return with browser history. Solid graph edges indicate resolved links. Dashed edges with the inference label in the list indicate a weaker assumption. Zoom or focus a node for dense projections. Opposing cycle arrows share a canvas line and retain separate evidence entries. The graph does not limit the impact query.

Settings controls local theme, spacing, sidebar, motion, editor and graph preferences. The OS motion setting takes precedence. Downloads and print use local text. Report generation gives a status notification. The help dialog documents keyboard use, limits and privacy. See the [workspace implementation](../src/features/workspace) for each action and boundary.

## Planned workspace behavior

The following guidance is for subsequent phases. It describes product goals beyond the component preview.

## Navigation and page economy

| Surface | What belongs there |
|---|---|
| Public home | **Open Workspace** enters Guest Mode. **Explore Demo** opens the PaperTrade preview. Anchors reach features, workflow, architecture and FAQ. Include only implemented destinations. |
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

Use 120–180 ms opacity or color transitions for menus and selection. Avoid auto-panning on every update. Honor reduced motion by removing transitions, animated layout and smooth scrolling. Prefer CSS for simple transitions and Motion for explicit replay or coordinated transitions. Every control must work in its released phase.
