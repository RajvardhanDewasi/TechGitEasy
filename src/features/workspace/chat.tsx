import { useState, useRef, useEffect } from "react";
import { z } from "zod";
import { useAccount } from "@/features/account";
import { CopyButton } from "@/components/ui/developer";

import type { Proof } from "@/analysis/assistant/search";
import type { Result, Span } from "@/analysis/semantic/model";
import type { Project } from "@/ingestion/analyze";

import { device } from "./device";

type Local = {
  project: Project;
  r: Result;
  saved: boolean;
  node?: number;
  go: (s: Span) => void;
};
const span = z.object({
  path: z.string(),
  repo: z.string(),
  snapshot: z.string(),
  file: z.string(),
  line: z.int().positive(),
  column: z.int().positive(),
  endLine: z.int().positive(),
  endColumn: z.int().positive(),
  start: z.int().nonnegative(),
  end: z.int().nonnegative(),
});
const turn = z.object({
  question: z.string(),
  text: z.string(),
  proof: z.array(z.object({ at: span, id: z.string(), reason: z.string() })),
  ids: z.array(z.string()),
  cache: z.string().optional(),
});
type Turn = z.infer<typeof turn>;
const history = z.array(z.object({ name: z.string(), messages: z.array(turn) })).min(1);
const blank = { name: "New conversation", messages: [] as Turn[] };
function ResponseText({ value }: { value: string }) {
  return (
    <>
      {value.split("```").map((s, i) =>
        i % 2 ? (
          <div key={i}>
            <CopyButton label="Copy code block" value={s} />
            <pre className="overflow-auto">{s}</pre>
          </div>
        ) : (
          <p key={i} className="whitespace-pre-wrap">
            {s}
          </p>
        ),
      )}
    </>
  );
}
export default function Chat({ local }: { local: Local }) {
  const { scope } = useAccount();
  const { repo, snapshot } = local.r;
  const [threads, set] = useState<z.infer<typeof history>>([blank]),
    [i, pick] = useState(0),
    [saved, keep] = useState(false),
    [ready, load] = useState(false);
  const [q, write] = useState(""),
    [notice, say] = useState(""),
    [busy, wait] = useState(false);
  const worker = useRef<Worker | null>(null),
    queue = useRef(Promise.resolve());
  const canSave = local.saved;
  useEffect(() => {
    let live = true;
    async function restore() {
      if (canSave)
        try {
          const data = history.safeParse(await (await device(scope)).readChats(repo, snapshot));
          if (live && data.success) {
            set(data.data);
            keep(true);
          }
        } catch {
          if (live) say("History unavailable. Using memory.");
        }
      if (live) load(true);
    }
    void restore();
    return () => {
      live = false;
      worker.current?.terminate();
    };
  }, [scope, repo, snapshot, canSave]);
  function update(next: typeof threads, persist = saved) {
    set(next);
    if (persist || saved)
      queue.current = queue.current
        .then(async () => {
          await (await device(scope)).saveChats(repo, snapshot, persist ? next : null);
        })
        .catch(() => say("Could not update local history."));
  }
  const thread = threads[i]!,
    focus =
      local.r.graph?.nodes[local.node ?? -1] ??
      local.r.graph?.nodes.find((n) => n.kind === "Function") ??
      local.r.graph?.nodes[0];
  function add(message: Turn) {
    update(
      threads.map((t, j) =>
        j === i
          ? {
              name: t.name === blank.name ? message.question.slice(0, 65) : t.name,
              messages: [message, ...t.messages].slice(0, 50),
            }
          : t,
      ),
    );
  }
  function search(question: string) {
    if (busy || !question.trim()) return;
    wait(true);
    say("Searching local evidence…");
    const w = new Worker(new URL("../../workers/assistant.worker.ts", import.meta.url), {
      type: "module",
    });
    worker.current = w;
    w.onerror = () => {
      wait(false);
      say("Search unavailable. Retry the search or open Code Explorer.");
      w.terminate();
    };
    w.onmessage = ({ data: proof }: MessageEvent<Proof[]>) => {
      w.terminate();
      wait(false);
      say("");
      write("");
      add({
        question,
        text: proof.length
          ? "Local evidence · " +
            proof[0]!.reason +
            ". Inferred edges are candidates only. " +
            (local.r.status === "complete" ? "" : "Analysis is incomplete.")
          : "Insufficient evidence. Try a file or symbol name.",
        proof,
        ids: [],
      });
    };
    w.postMessage({
      question,
      node: local.node,
      r: local.r,
      files: local.project.files.map(({ path, id, code }) => ({ path, id, code })),
    });
  }

  if (!ready) return <p>Opening assistant…</p>;
  return (
    <section className="box stack min-w-0 break-words" aria-label="Repository assistant">
      <h2>Local repository assistant</h2>
      <fieldset disabled={busy} className="stack min-w-0">
        <div className="bar">
          <select
            aria-label="Conversations"
            className="pill max-w-full"
            value={i}
            onChange={(e) => {
              pick(Number(e.target.value));
            }}
          >
            {threads.map((t, j) => (
              <option key={j} value={j}>
                {t.name}
              </option>
            ))}
          </select>
          <input
            className="pill max-w-full"
            aria-label="Rename conversation"
            maxLength={80}
            value={thread.name}
            onChange={(e) =>
              update(threads.map((t, j) => (i === j ? { ...t, name: e.target.value } : t)))
            }
          />
          <button
            className="pill"
            onClick={() => {
              update([blank, ...threads]);
              pick(0);
            }}
          >
            New chat
          </button>
          <button
            className="pill"
            onClick={() => {
              update(threads.length === 1 ? [blank] : threads.filter((_, j) => j !== i));
              pick(0);
            }}
          >
            Delete chat
          </button>
          {canSave && (
            <label>
              <input
                type="checkbox"
                checked={saved}
                onChange={() => {
                  update(threads, !saved);
                  keep(!saved);
                }}
              />{" "}
              Save history on this device (uncheck to erase)
            </label>
          )}
        </div>

        <p>
          Local search only · No uploads or model calls. Gemini is unavailable for imported
          repositories. {local.node !== undefined && "Focused on " + focus?.label}
        </p>
        <div className="bar">
          {[
            ...(focus ? ["Explain " + focus.label, "Impact and tests for " + focus.label] : []),
            ...local.project.files
              .filter((f) => /\.[cm]?[jt]sx?$/.test(f.path))
              .slice(0, 2)
              .map((f) => "Dependencies of " + f.path),
          ].map((s) => (
            <button key={s} className="pill" onClick={() => search(s)}>
              {s}
            </button>
          ))}
        </div>
        <textarea
          aria-label="Repository question"
          className="box"
          maxLength={2000}
          value={q}
          onChange={(e) => write(e.target.value)}
        />
        <button className="pill" disabled={!q.trim()} onClick={() => search(q)}>
          Search locally
        </button>
      </fieldset>
      <p role="status">{notice}</p>
      {thread.messages.map((m, j) => (
        <article className="box stack" key={j}>
          <h3>{m.question}</h3>
          <ResponseText value={m.text} />
          <CopyButton label="Copy response" value={m.text} />
          {m.proof.map(({ id, at, reason }) => {
            const f = local.project.files.find((f) => f.id === at.file && f.path === at.path);
            if (!f || at.snapshot !== snapshot || at.repo !== repo) return null;
            const raw = f.code.slice(at.start, Math.min(at.end || 800, at.start + 800));
            const code =
              /private key|api[_-]?key|password\s*[:=]|token\s*[:=]|bearer\s+|secret\s*[:=]/i.test(
                raw,
              )
                ? "Sensitive-looking excerpt withheld."
                : raw;
            return (
              <div key={id}>
                <button className="jump text-left" onClick={() => local.go(at)}>
                  {id} · {at.path}:{at.line} · {reason}
                </button>
                <CopyButton label="Copy excerpt" value={code} />
                <pre className="overflow-auto">{code}</pre>
              </div>
            );
          })}
        </article>
      ))}
    </section>
  );
}
