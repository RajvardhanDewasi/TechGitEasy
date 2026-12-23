import { demoFiles } from "@/analysis/demo";

// Presentation for the fixed demo only. The worker receives the original text.
function tokenClass(value: string) {
  if (/^(const|export|function|import|from|return)$/.test(value)) return "keyword";
  if (value === "number") return "type";
  if (value === "positionValue") return "function";
  if (value.startsWith('"')) return "string";
  return "numeric";
}

export function SampleCode() {
  return (
    <section aria-label="Demo source files" className="sources">
      {demoFiles.map((file) => (
        <div className="file" key={file.path}>
          <h2 className="file-name flex items-center gap-2">
            <span className="ts" aria-hidden>
              TS
            </span>
            {file.path}
          </h2>
          <pre tabIndex={0} aria-label={file.path + " source"}>
            <code>
              {file.source.split("\n").map((line, i) => (
                <span className="line" key={i}>
                  <span className="line-number" aria-hidden>
                    {i + 1}
                  </span>
                  {line
                    .split(
                      /("[^"]*"|\b(?:export|const|function|import|from|return|number|positionValue|\d+)\b)/g,
                    )
                    .map((part, j) =>
                      j % 2 ? (
                        <span className={tokenClass(part)} key={j}>
                          {part}
                        </span>
                      ) : (
                        part
                      ),
                    )}
                  {"\n"}
                </span>
              ))}
            </code>
          </pre>
        </div>
      ))}
    </section>
  );
}
