import { coverage, maxBytes } from "@/analysis/coverage";
import { recommend, checklist, type Selection } from "@/analysis/recommend";
import type { Trace } from "@/analysis/impact/trace";
import type { Result } from "@/analysis/semantic/model";
export type Request =
  | { kind: "select"; r: Result; t: Trace; file?: File }
  | { kind: "export"; format: string; historical: boolean; selection: Selection };
export type Reply =
  | { kind: "result"; selection: Selection }
  | { kind: "download"; text: string; format: string }
  | { kind: "error" };
self.onmessage = async ({ data }: MessageEvent<Request>) => {
  const send = (m: Reply) => self.postMessage(m);
  try {
    if (data.kind === "export") {
      const { selection, historical, format } = data;
      send({
        kind: "download",
        format,
        text:
          format === "JSON"
            ? JSON.stringify({ historical, ...selection }, null, 2)
            : checklist(selection, historical),
      });
    } else {
      const { r, t, file } = data;
      if (file && file.size > maxBytes) throw Error("Limit");
      const cov = file ? coverage(r, await file.text()) : undefined;
      send({ kind: "result", selection: recommend(r, t, cov) });
    }
  } catch {
    send({ kind: "error" });
  }
};
