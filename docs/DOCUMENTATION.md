# Documentation and reports

> Phase 16E supersedes earlier fixture workflows. Use a real public import or local ZIP. Live Gemini generation has no eligible revision. Keep AI disabled. See the [current production audit](PRODUCTION_EXPERIENCE_AUDIT.md).

## Create an imported document

1. Open an analyzed local ZIP or public GitHub snapshot. Choose **Documentation & reports**. Choose a type and, for a hypothetical change, select a file or symbol. Choose **Generate locally**. Changing the target requires regeneration.
2. For a real snapshot comparison, start with **Impact Analyzer**, compare saved revisions and choose **Document this impact**. From Test Intelligence choose **Document these recommendations** on the head side to include the current evidence, including any matching coverage. Without a target the generator reports test inventory and explains why no impact trace is available.
3. Expand **Sections and order**. Select sections and use the arrows to move them. These controls rebuild the Markdown from generated evidence. Edit after arranging. Switching template, rearranging, restoring history, closing or regenerating prompts before replacing manual edits. A browser unload warning is requested for unsaved text.
4. Check the contents links and source evidence. Opening an evidence location closes the dialog and takes you to the analyzed source. Base-only references are labeled historical and must be inspected through Impact Analyzer. Source links reflect the generated sections, not free-form edits.
5. Save on device explicitly for a previously saved import. Reopen the same snapshot, generate and use History to restore the Markdown. History holds the last ten saves for that account and revision. Restored text can refer to an earlier comparison. Diagrams and source links reflect the current generation. A memory-only import keeps draft history until the dialog closes.

## Evidence rules

- The README and reports identify the snapshot, engine, scope and unresolved evidence. The generator uses accepted files only. It emits up to 120 records per section, truncates long fields and labels omitted records. Absence of a supported pattern does not establish absence in the repository.
- Setup instructions use an explicitly declared npm, pnpm, Yarn or Bun packageManager and nonempty script names from package.json. Unknown managers get script names only. Review all lifecycle scripts independently before installing anything. No imported scripts or command bodies are evaluated.
- Declarations show extracted names, parameter names where available, line counts, call examples and complexity. API paths and handlers come from the semantic index. Prisma model references use same-file model declarations with conventional line formatting. ORM calls are inferred operations. There is no general SQL schema resolver.
- Quality uses default thresholds. Hypothetical impact uses six hops. Existing comparisons retain their own depth, revision and selected changes. Test recommendations are not execution results. Verify changes with the full regression suite.
- Six diagram projections share a sanitized edge list. Mermaid is generated as flowchart LR source. SVG is a local edge-by-edge representation of that same data. The application does not execute a Mermaid parser. Dashed links are inferred. Beyond 18 input links the projection groups by the first two path components and shows up to 18 unique links. Use Architecture for full exploration.

## Exports and privacy

Markdown, JSON and HTML use the edited document after text filtering. Preview supports headings, paragraphs and lists. HTML has a restrictive content security policy, local contents anchors and A4 print styles. Choose **Print / PDF** and the browser's PDF destination. The diagram checkbox adds all six SVG figures to HTML and print. The ZIP always contains Markdown, HTML, JSON, six Mermaid sources and six SVGs, even when corresponding text sections were omitted.

The generator avoids raw source excerpts, script bodies and credential values by design. It replaces common secret patterns, URLs, email addresses and unsupported markup. Automated filtering cannot detect every confidential identifier. Review paths, symbols, edited text, coverage labels and diagrams before sharing. Use individual downloads instead of the bundle when omitting diagrams. Downloaded files are outside local workspace erasure.

Gemini is unavailable for imported content. In PaperTrade A Documentation choose an eligible document, **Enhance sample section with Gemini**, check usage, review the frozen question and excerpts and approve a single send. **Add cited explanation** appends a reviewed response to that sample preview and Markdown. No editor draft is submitted. See [operator requirements](GEMINI_SETUP.md).
