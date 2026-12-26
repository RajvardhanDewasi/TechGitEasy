import { generate, type Input, type Book } from "@/analysis/documents";
import { clean, html } from "@/analysis/doc-text";
export type Request =
  | { kind: "generate"; input: Input }
  | {
      kind: "export";
      format: string;
      title: string;
      md: string;
      charts: Book["charts"];
      header: string;
    };
export type Reply =
  { kind: "book"; book: Book } | { kind: "file"; blob: Blob; name: string } | { kind: "error" };
self.onmessage = async ({ data }: MessageEvent<Request>) => {
  const send = (m: Reply) => self.postMessage(m);
  try {
    if (data.kind === "generate") {
      send({ kind: "book", book: generate(data.input) });
      return;
    }
    const { format, title, charts, header } = data,
      md = clean(data.md);
    const name = title === "README.md" ? "README.md" : "documentation.md";
    const page = html(
      md,
      charts.map((x) => x.svg),
    );
    const json = JSON.stringify(
      {
        title,
        scope: header,
        markdown: md,
        sections: md
          .split(/^## /m)
          .slice(1)
          .map((x) => {
            const [heading, ...lines] = x.split("\n");
            return { heading, lines: lines.filter(Boolean) };
          }),
        diagrams: charts.map(({ title, mermaid }) => ({ title, mermaid })),
      },
      null,
      2,
    );
    const outputs: Record<string, string> = {
      [name]: md,
      "report.json": json,
      "index.html": page,
    };
    if (format === "ZIP") {
      const { ZipWriter, BlobWriter, TextReader } = await import("@zip.js/zip.js");
      const zip = new ZipWriter(new BlobWriter("application/zip"), { useWebWorkers: false });
      for (const [file, text] of Object.entries(outputs))
        await zip.add(file, new TextReader(text));
      for (const chart of charts) {
        const path = "diagrams/" + chart.title.replaceAll(" ", "-");
        await zip.add(path + ".mmd", new TextReader(chart.mermaid));
        await zip.add(path + ".svg", new TextReader(chart.svg));
      }
      send({ kind: "file", blob: await zip.close(), name: "documentation.zip" });
    } else {
      const file = format === "JSON" ? "report.json" : format === "HTML" ? "index.html" : name;
      send({
        kind: "file",
        name: file,
        blob: new Blob([outputs[file]!], {
          type:
            format === "JSON"
              ? "application/json"
              : format === "HTML"
                ? "text/html"
                : "text/markdown",
        }),
      });
    }
  } catch {
    send({ kind: "error" });
  }
};
