import { useRef, useEffect, useLayoutEffect, useState } from "react";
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
export type Place = { line: number; column: number; top?: number; left?: number };
export type Controls = {
  place: Place;
  occurrences: Span[];
  move: (place: Place, selection: string) => void;
  hover: (line: number, column: number) => string | undefined;
  action: (key: string, line: number, column: number) => void;
};
export default function Monaco({
  code,
  line,
  span,
  controls,
  path,
}: {
  code: string;
  line: number;
  span?: Span;
  controls?: Controls;
  path?: string;
}) {
  const live = useRef(controls),
    marks = useRef<editor.IEditorDecorationsCollection | null>(null);
  const [tip, show] = useState<{ text: string; x: number; y: number }>();
  useLayoutEffect(() => {
    live.current = controls;
  });
  const place = controls?.place;
  const host = useRef<HTMLDivElement>(null);
  const { resolvedTheme } = useTheme();
  const { size, lines, wrap, theme, mini } = useOptions();
  const light = theme === "Workspace" ? resolvedTheme === "light" : theme === "Light";
  useEffect(() => {
    const model = editor.createModel(
      code,
      !path || /\.(?:[cm]?[jt]sx?|json)$/i.test(path) ? "papertrade" : "plaintext",
    );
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
          className: span ? undefined : "line-focus",
          linesDecorationsClassName: "gutter-focus",
        },
      },
    ]);
    const node = host.current!;
    node.dataset.model = model.uri.toString();
    const key = (e: KeyboardEvent) => {
      if (e.key !== "F12" || !live.current) return;
      e.preventDefault();
      e.stopPropagation();
      const pos = view.getPosition()!;
      live.current.action(
        e.shiftKey ? "references" : e.altKey ? "peek" : "definition",
        pos.lineNumber,
        pos.column,
      );
    };
    if (place) {
      marks.current = view.createDecorationsCollection();
      view.setPosition({ lineNumber: place.line, column: place.column });
      if (place.top !== undefined)
        view.setScrollPosition({ scrollTop: place.top, scrollLeft: place.left ?? 0 });
      else view.revealLineInCenterIfOutsideViewport(place.line);
      const record = () => {
        const p = view.getPosition(),
          selection = view.getSelection();
        if (p && selection)
          live.current?.move(
            {
              line: p.lineNumber,
              column: p.column,
              top: view.getScrollTop(),
              left: view.getScrollLeft(),
            },
            model.getValueInRange(selection),
          );
      };
      view.onDidChangeCursorSelection(record);
      view.onDidScrollChange(record);
      node.addEventListener("keydown", key, true);
      view.onMouseDown((e) => {
        const p = e.target.position;
        if (p && (e.event.ctrlKey || e.event.metaKey))
          live.current?.action("definition", p.lineNumber, p.column);
      });
      view.onContextMenu((e) => {
        e.event.preventDefault();
        const p = e.target.position;
        if (p) live.current?.action("menu", p.lineNumber, p.column);
      });
      view.onMouseMove((e) => {
        const p = e.target.position,
          text = p && live.current?.hover(p.lineNumber, p.column);
        const box = node.getBoundingClientRect();
        show(
          text
            ? {
                text,
                x: Math.max(
                  0,
                  Math.min(box.width - 320, e.event.browserEvent.clientX - box.left),
                ),
                y: Math.max(0, e.event.browserEvent.clientY - box.top - 48),
              }
            : undefined,
        );
      });
      view.onMouseLeave(() => show(undefined));
    } else view.revealLineInCenterIfOutsideViewport(line);
    return () => {
      node.removeEventListener("keydown", key, true);
      marks.current = null;
      view.dispose();
      model.dispose();
      delete node.dataset.model;
    };
  }, [code, line, light, lines, mini, size, wrap, span, place, path]);
  const occurrences = controls?.occurrences;
  useEffect(() => {
    marks.current?.set(
      (occurrences ?? []).map((s) => ({
        range: new Range(s.line, s.column, s.endLine, s.endColumn),
        options: { inlineClassName: "source-occurrence" },
      })),
    );
  }, [occurrences, code, line, light, lines, mini, size, wrap, span, place]);
  return (
    <div className="relative min-h-0 min-w-0">
      <div ref={host} className="monaco-host" data-line={line} />
      {tip && (
        <div role="tooltip" className="source-tip box" style={{ left: tip.x, top: tip.y }}>
          {tip.text}
        </div>
      )}
    </div>
  );
}
