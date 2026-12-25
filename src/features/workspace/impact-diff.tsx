import { useEffect, useRef } from "react";
import { editor } from "monaco-editor/editor";
import { useTheme } from "next-themes";
import { useOptions } from "./options";
export default function Diff({
  left,
  right,
  a,
  b,
}: {
  left: string;
  right: string;
  a: number;
  b: number;
}) {
  const host = useRef<HTMLDivElement>(null);
  const { resolvedTheme } = useTheme(),
    { theme } = useOptions();
  const light = theme === "Light" || (theme === "Workspace" && resolvedTheme === "light");
  useEffect(() => {
    globalThis.MonacoEnvironment ??= {
      getWorker: () =>
        new Worker(new URL("../../workers/monaco.worker.ts", import.meta.url), {
          type: "module",
        }),
    };
    const original = editor.createModel(left, "plaintext"),
      modified = editor.createModel(right, "plaintext");
    const view = editor.createDiffEditor(host.current!, {
      automaticLayout: true,
      readOnly: true,
      originalEditable: false,
      domReadOnly: true,
      links: false,
      contextmenu: false,
      renderSideBySide: true,
      useInlineViewWhenSpaceIsLimited: false,
      ignoreTrimWhitespace: false,
      maxComputationTime: 1800,
      minimap: { enabled: false },
      theme: light ? "vs" : "vs-dark",
    });
    let model: editor.IDiffEditorViewModel | undefined;
    const frame = requestAnimationFrame(() => {
      model = view.createViewModel({ original, modified });
      view.setModel(model);
      view.getOriginalEditor().revealLineInCenter(a);
      view.getModifiedEditor().revealLineInCenter(b);
    });
    return () => {
      cancelAnimationFrame(frame);
      // Allow an in-flight diff to read its models before releasing them on navigation.
      const dispose = () => {
        view.dispose();
        model?.dispose();
        original.dispose();
        modified.dispose();
      };
      if (!model) dispose();
      else {
        const timeout = new Promise<void>((resolve) => setTimeout(resolve, 5000));
        void Promise.race([model.waitForDiff(), timeout]).then(dispose, dispose);
      }
    };
  }, [left, right, a, b, light]);
  return (
    <div className="min-w-0 overflow-auto">
      <div ref={host} data-testid="impact-diff" style={{ minWidth: 650, height: 340 }} />
    </div>
  );
}
