import { useRef, useEffect } from "react";
import { editor, languages, Range } from "monaco-editor/editor";
import { useTheme } from "next-themes";
import { useOptions } from "./options";
// Inert tokenization only. No language server, package resolution or CDN loader.
if (!languages.getLanguages().some((l) => l.id === "papertrade")) {
  languages.register({ id: "papertrade" });
  languages.setMonarchTokensProvider("papertrade", {
    tokenizer: {
      root: [
        [/"[^"]*"/, "string"],
        [
          /\b(export|const|function|return|async|await|import|from|type|if|throw|new|as|number|null)\b/,
          "keyword",
        ],
        [/\d+(\.\d+)?/, "number"],
        [/\w+(?=\()/, "type.identifier"],
      ],
    },
  });
}
import type { Span } from "@/analysis/semantic/model";
export default function Monaco({
  code,
  line,
  span,
  onDefinition,
}: {
  code: string;
  line: number;
  span?: Span;
  onDefinition?: (line: number, column: number) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const { resolvedTheme } = useTheme();
  const { size, lines, wrap, theme, mini } = useOptions();
  const light = theme === "Workspace" ? resolvedTheme === "light" : theme === "Light";
  useEffect(() => {
    const model = editor.createModel(code, "papertrade");
    const view = editor.create(host.current!, {
      model,
      automaticLayout: true,
      readOnly: true,
      domReadOnly: true,
      tabFocusMode: true,
      contextmenu: false,
      links: false,
      folding: false,
      scrollBeyondLastLine: false,
      lineNumbers: lines ? "on" : "off",
      wordWrap: wrap ? "on" : "off",
      fontSize: Number(size),
      lineHeight: Number(size) * 1.7,
      theme: light ? "vs" : "vs-dark",
      minimap: { enabled: mini },
      padding: { top: 16 },
      ariaLabel: "Read-only source",
      renderLineHighlight: "none",
    });
    view.createDecorationsCollection([
      {
        range: span
          ? new Range(span.line, span.column, span.endLine, span.endColumn)
          : new Range(line, 1, line, 1),
        options: {
          isWholeLine: !span,
          inlineClassName: span ? "line-focus" : undefined,
          className: "line-focus",
          linesDecorationsClassName: "gutter-focus",
        },
      },
    ]);
    if (onDefinition) {
      view.onMouseDown((e) => {
        const p = e.target.position;
        if (p && (e.event.ctrlKey || e.event.metaKey)) onDefinition(p.lineNumber, p.column);
      });
      view.onKeyDown((e) => {
        const p = view.getPosition();
        if (p && e.browserEvent.key === "F12") {
          e.preventDefault();
          onDefinition(p.lineNumber, p.column);
        }
      });
    }
    view.revealLineInCenterIfOutsideViewport(line);
    return () => {
      view.dispose();
      model.dispose();
    };
  }, [code, line, light, lines, mini, size, wrap, span, onDefinition]);
  return <div ref={host} className="monaco-host" data-line={line} />;
}
