"use client";
import { useEffect, useRef, useState } from "react";
import {
  CircleCheck,
  FileCode2,
  ArrowRight,
  Play,
  Square,
  Terminal,
  RotateCcw,
} from "lucide-react";
import { animate } from "motion";
import { demoFiles, type AnalysisResult } from "@/analysis/demo";
import { isReply, type AnalysisRequest } from "@/workers/protocol";
import { appConfig } from "@/config/app";
import { Button } from "@/components/ui/button";
import { SampleCode } from "./sample-code";

type State =
  | { status: "Ready" | "Running" | "Cancelled" | "Failed" }
  | { status: "Complete"; result: AnalysisResult };

export function WorkerDemo() {
  const [state, setState] = useState<State>({ status: "Ready" });
  const active = useRef<Worker | null>(null);
  const sequence = useRef(0);
  const output = useRef<HTMLDivElement>(null);
  useEffect(
    () => () => {
      active.current?.terminate();
      active.current = null;
    },
    [],
  );
  useEffect(() => {
    if (
      state.status === "Complete" &&
      output.current &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      const transition = animate(output.current, { opacity: [0.5, 1] }, { duration: 0.15 });
      return () => transition.stop();
    }
  }, [state.status]);

  function finish(next: State) {
    active.current?.terminate();
    active.current = null;
    setState(next);
  }
  function run() {
    if (active.current) return;
    const jobId = ++sequence.current;
    setState({ status: "Running" });
    try {
      const worker = new Worker(new URL("../workers/analysis.worker.ts", import.meta.url), {
        type: "module",
        name: "techgiteasy-demo",
      });
      active.current = worker;
      const fail = () => {
        if (active.current === worker) finish({ status: "Failed" });
      };
      worker.onerror = fail;
      worker.onmessageerror = fail;
      worker.onmessage = ({ data }: MessageEvent<unknown>) => {
        if (active.current !== worker) return;
        if (!isReply(data) || data.jobId !== jobId || data.type === "ERROR") {
          fail();
          return;
        }
        finish({ status: "Complete", result: data.result });
      };
      worker.postMessage({
        type: "ANALYZE",
        jobId,
        files: demoFiles,
      } satisfies AnalysisRequest);
    } catch {
      finish({ status: "Failed" });
    }
  }
  const running = state.status === "Running";
  return (
    <>
      <div className="intro">
        <div>
          <h1>Analysis sandbox</h1>
          <p>{appConfig.description}</p>
        </div>
        <Button className="run" onClick={running ? () => finish({ status: "Cancelled" }) : run}>
          {running ? (
            <Square size={15} />
          ) : state.status === "Ready" ? (
            <Play size={15} fill="currentColor" />
          ) : (
            <RotateCcw size={16} />
          )}
          {running ? "Cancel" : state.status === "Ready" ? "Run analysis" : "Run again"}
        </Button>
      </div>
      <div className="workspace">
        <div className="input-pane">
          <div className="pane-heading">
            <FileCode2 aria-hidden size={17} />
            Demo files<span className="count">{demoFiles.length}</span>
          </div>
          <SampleCode />
        </div>
        <section className="output-pane" aria-label="Worker output">
          <div className="pane-heading">
            <Terminal size={18} aria-hidden />
            Worker output
            <span className="status" data-state={state.status} role="status">
              {state.status}
            </span>
          </div>
          <div className="output" ref={output} aria-live="polite">
            {state.status === "Complete" ? (
              <Results result={state.result} />
            ) : (
              <>
                <Processor />
                {state.status === "Failed" ? (
                  <div role="alert">
                    <h2>Analysis failed</h2>
                    <p>Check that your browser allows workers, then try again.</p>
                  </div>
                ) : (
                  <div>
                    <h2>
                      {running
                        ? "Parsing TypeScript…"
                        : state.status === "Cancelled"
                          ? "Analysis cancelled"
                          : "Ready to analyze"}
                    </h2>
                    <p>
                      {running
                        ? "The Web Worker is reading both files."
                        : "Run the demo to find a function and trace its import across both files."}
                    </p>
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      </div>
    </>
  );
}

function Results({ result: { declaration, dependency } }: { result: AnalysisResult }) {
  return (
    <div className="results">
      <h2 className="flex items-center gap-2">
        <CircleCheck size={20} />
        Analysis complete
      </h2>
      <h3>Exported function</h3>
      <code>{declaration.name}()</code>
      <p>
        {declaration.file} · Line {declaration.line}
      </p>
      <h3>Import relationship</h3>
      <div className="flex flex-wrap items-center gap-2">
        <code>{dependency.from}</code>
        <ArrowRight size={16} aria-label="imports" />
        <code>{dependency.to}</code>
      </div>
      <p>
        Line {dependency.line} · <code>{dependency.specifier}</code>
      </p>
    </div>
  );
}

function Processor() {
  return (
    <svg
      className="processor"
      width="196"
      height="126"
      viewBox="0 0 196 126"
      fill="none"
      stroke="currentColor"
      strokeLinejoin="round"
      aria-hidden
    >
      <g opacity=".5">
        <path d="M56 58 27 41H9m51 36L30 95H13m128-37 30-17h17m-52 36 30 18h17M98 26V8m0 96v14" />
        {[
          [7, 41],
          [11, 95],
          [190, 41],
          [185, 95],
          [98, 6],
          [98, 120],
        ].map(([cx, cy], i) => (
          <circle key={i} cx={cx} cy={cy} r="2" />
        ))}
      </g>
      {[24, 12, 0].map((y, i) => (
        <g key={y} transform={`translate(0 ${y})`} opacity={0.5 + i * 0.25}>
          <path d="M45 51v7l53 30 53-30v-7" fill="var(--surface)" />
          <path d="M45 51 98 21 151 51 98 81Z" fill="var(--chip)" />
          <path d="M98 81v7" />
        </g>
      ))}
      <path
        d="m86 46-12 6 12 6m24-12 12 6-12 6m-6-17L92 63"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
