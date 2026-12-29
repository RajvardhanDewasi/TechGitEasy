import Chat from "./chat";
import { useAccount } from "@/features/account";
import { clean } from "@/analysis/doc-text";
import { useState, useContext } from "react";
import { useSearchParams } from "next/navigation";
import { Printer, Download, FileText } from "lucide-react";
import { CopyButton } from "@/components/ui/developer";
import { Toast } from "@/components/ui/interactive";
import { Button } from "@/components/ui/button";
import { documents, reports, generate } from "@/analysis/sample/documents";
import { entity } from "@/analysis/sample/repository";
import { download, type ToolProps } from "./tools";
import { SaveReport } from "./device";
import { Session } from "./session";
function Publication({ s, id, compare, report }: ToolProps & { report: boolean }) {
  const names = report ? reports : documents;
  const q = useSearchParams();
  const [selected, set] = useState(report && q.get("report") === "tests" ? 3 : 0),
    [raw, source] = useState(false);
  const title = names[selected]!;
  const [prepared, prepare] = useState<ReturnType<typeof generate>>();
  const { scope } = useAccount();
  const [ai, toggle] = useState(false),
    [enhancement, add] = useState<{ key: string; text: string }>();
  const topic = [0, 0, 1, 2, 4, 3][selected];
  const key = JSON.stringify([scope, title, s.revision, id, compare]);
  const base = prepared ?? generate(title, s, id, compare);
  const data =
    !report && s.revision === "A" && enhancement?.key === key
      ? {
          ...base,
          markdown: base.markdown + "\n\n## Reviewed Gemini explanation\n\n" + enhancement.text,
        }
      : base;
  const filename = title.toLowerCase().replaceAll(" ", "-") + "-" + s.revision;
  const session = useContext(Session);
  const [generated, mark] = useState("");
  function save(json = false) {
    download(
      filename + (json ? ".json" : ".md"),
      json ? JSON.stringify(data, null, 2) : data.markdown,
    );
    if (report) session.record(title + " · " + data.revision);
  }
  return (
    <div className="browser-grid publishing">
      <section className="box">
        <h2>{report ? "Report category" : "Document type"}</h2>
        {names.map((x, i) => (
          <button
            key={x}
            className="row"
            aria-pressed={i === selected}
            onClick={() => {
              toggle(false);
              set(i);
              mark("");
              prepare(undefined);
            }}
          >
            {x}
          </button>
        ))}
        {report ? (
          <>
            <p className="my-4">
              Change · {compare ? "Snapshot comparison" : entity(s, id).name}
            </p>
            <Button
              onClick={() => {
                prepare(generate(title, s, id, compare));
                session.record(title + " · " + data.revision);
                mark(title);
              }}
            >
              Generate report
            </Button>
            {generated && (
              <SaveReport
                key={title + data.revision}
                rev={data.revision === "A" ? "A" : "B"}
                title={title}
                markdown={data.markdown}
              />
            )}
            {generated && <Toast message={generated + " generated locally"} />}
            <h3 className="mt-5">This session</h3>
            {session.reports.length ? (
              session.reports.map((t, i) => <p key={i}>{t}</p>)
            ) : (
              <p>No reports generated yet.</p>
            )}
          </>
        ) : (
          <>
            <p>Structural Markdown from the sample.</p>
            {s.revision === "A" && (
              <button className="pill" onClick={() => toggle(!ai)}>
                {ai ? "Close enhancement" : "Enhance sample section with Gemini"}
              </button>
            )}
          </>
        )}
      </section>
      <section className="stack">
        <div data-tour="documentation" className="bar">
          <div className="seg">
            {["Preview", "Markdown"].map((t, i) => (
              <button key={t} aria-pressed={raw === !!i} onClick={() => source(!!i)}>
                {t}
              </button>
            ))}
          </div>
          <CopyButton value={data.markdown} label="Copy Markdown" />
          <button className="pill" onClick={() => save()}>
            <Download size={15} />
            Markdown
          </button>
          {report && (
            <button className="pill" onClick={() => save(true)}>
              <FileText size={15} />
              JSON
            </button>
          )}
          <button className="pill" onClick={() => window.print()}>
            <Printer size={15} />
            Print / PDF
          </button>
        </div>
        {ai && !report && s.revision === "A" && (
          <Chat
            key={key}
            section={topic}
            apply={(answer) => {
              add({ key, text: clean(answer) });
              toggle(false);
            }}
          />
        )}
        {raw && <pre className="box whitespace-pre-wrap">{data.markdown}</pre>}
        {!raw &&
          data.markdown.split("\n").filter((line) => line.startsWith("## ")).length > 3 && (
            <details>
              <summary>Contents</summary>
              <div className="bar">
                {data.markdown.split("\n").map((line, i) =>
                  line.startsWith("## ") ? (
                    <a className="jump" href={"#part-" + i} key={i}>
                      {line.slice(3)}
                    </a>
                  ) : null,
                )}
              </div>
            </details>
          )}
        <article className="box paper" data-hidden={raw}>
          {data.markdown.split("\n").map((line, i) =>
            line.startsWith("# ") ? (
              <h2 key={i}>{line.slice(2)}</h2>
            ) : line.startsWith("## ") ? (
              <h3 key={i} id={"part-" + i}>
                {line.slice(3)}
              </h3>
            ) : line ? (
              <p key={i}>{line}</p>
            ) : null,
          )}
        </article>
      </section>
    </div>
  );
}
export function Documentation(props: ToolProps) {
  return <Publication {...props} report={false} />;
}
export function Reports(props: ToolProps) {
  return <Publication {...props} report />;
}
