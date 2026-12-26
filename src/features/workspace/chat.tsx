import { useState, useRef, useEffect } from "react";
import { z } from "zod";
import { useAccount } from "@/features/account";
import { CopyButton } from "@/components/ui/developer";
import { A } from "@/analysis/sample/repository";
import {
  context,
  topics,
  status,
  revision,
  version,
  validate,
} from "@/analysis/assistant/contract";
import type { Proof } from "@/analysis/assistant/search";
import type { Result, Span } from "@/analysis/semantic/model";
import type { Project } from "@/ingestion/analyze";
import { digest } from "@/ingestion/scan";
import { device } from "./device";
import { Citation } from "./tools";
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
export default function Chat({
  local,
  section,
  apply,
}: {
  local?: Local;
  section?: number;
  apply?: (answer: string) => void;
}) {
  const { user, scope } = useAccount();
  const repo = local?.r.repo ?? "reviewed-sample",
    snapshot = local?.r.snapshot ?? revision;
  const [threads, set] = useState<z.infer<typeof history>>([blank]),
    [i, pick] = useState(0),
    [saved, keep] = useState(false),
    [ready, load] = useState(false);
  const [topic, select] = useState(section ?? 0),
    [q, write] = useState(""),
    [consent, approve] = useState(false),
    [notice, say] = useState(""),
    [busy, wait] = useState(false),
    [usage, show] = useState<z.infer<typeof status>>();
  const worker = useRef<Worker | null>(null),
    queue = useRef(Promise.resolve());
  const canSave = !local || local.saved;
  const headers = { "x-workspace": user?.id ?? "", "content-type": "application/json" };
  const [keys, authorize] = useState<string[]>([]);
  async function keyFor(item: ReturnType<typeof context>, model: string) {
    const hash = await digest(JSON.stringify(item));
    return digest(JSON.stringify([scope, repo, snapshot, hash, item.question, model, version]));
  }
  async function check() {
    if (!user || local) return;
    try {
      const res = await fetch("/api/usage", { headers, cache: "no-store" });
      const info = status.parse(await res.json());
      const allowed =
        info.enabled && info.model && info.version === version
          ? await Promise.all(topics.map((t) => keyFor(context(t), info.model!)))
          : [];
      authorize(allowed);
      show(info);
      return info;
    } catch {
      authorize([]);
      show(undefined);
    }
  }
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
    ctx = context(topics[topic]!),
    focus =
      local?.r.graph?.nodes[local.node ?? -1] ??
      local?.r.graph?.nodes.find((n) => n.kind === "Function") ??
      local?.r.graph?.nodes[0];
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
    if (!local || busy || !question.trim()) return;
    wait(true);
    say("Searching local evidence…");
    const w = new Worker(new URL("../../workers/assistant.worker.ts", import.meta.url), {
      type: "module",
    });
    worker.current = w;
    w.onerror = () => {
      wait(false);
      say("Search unavailable.");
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
  async function send() {
    if (local || !user || !consent || busy) return;
    approve(false);
    wait(true);
    say("Checking eligibility…");
    try {
      const info = await check();
      if (!info?.enabled || info.version !== version || !info.model) {
        say("Gemini unavailable. Use the local evidence.");
        return;
      }
      const hash = await digest(JSON.stringify(ctx)),
        snippetIds = ctx.snippets.map((s) => s.id);
      const cache = await keyFor(ctx, info.model);
      const hit = threads.flatMap((t) => t.messages).find((m) => m.cache === cache);
      if (hit) {
        validate({ text: hit.text, references: hit.ids, insufficient: false }, snippetIds);
        add(hit);
        say("Cached answer · No generation.");
        return;
      }
      if (!info.remainingDay || !info.remainingMinute) {
        say("Limit reached. Use local evidence.");
        return;
      }
      say("Waiting for Gemini…");
      const res = await fetch("/api/ai", {
        method: "POST",
        headers,
        body: JSON.stringify({
          question: ctx.question,
          approved: true,
          hash,
          snapshotId: revision,
          snippetIds,
          requestId: crypto.randomUUID(),
        }),
      });
      if (!res.ok) {
        say(
          res.status === 429
            ? "Quota or provider limit reached. Retry later."
            : "No verified answer. Use local evidence.",
        );
        return;
      }
      const a = validate(await res.json(), snippetIds);
      add({
        question: ctx.question,
        text: a.text,
        ids: a.references,
        proof: [],
        cache: a.insufficient ? undefined : cache,
      });
      say("Gemini · Verify against cited lines.");
    } catch {
      say("No verified answer. Local evidence remains available.");
    } finally {
      wait(false);
      void check();
    }
  }
  if (!ready) return <p>Opening assistant…</p>;
  return (
    <section className="box stack min-w-0 break-words" aria-label="Repository assistant">
      <h2>{local ? "Local repository assistant" : "Gemini · Reviewed PaperTrade A"}</h2>
      <fieldset disabled={busy} className="stack min-w-0">
        <div className="bar">
          <select
            aria-label="Conversations"
            className="pill max-w-full"
            value={i}
            onChange={(e) => {
              pick(Number(e.target.value));
              approve(false);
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
              approve(false);
            }}
          >
            New chat
          </button>
          <button
            className="pill"
            onClick={() => {
              update(threads.length === 1 ? [blank] : threads.filter((_, j) => j !== i));
              pick(0);
              approve(false);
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
        {local ? (
          <>
            <p>
              Local search only · No uploads or model calls.{" "}
              {local.node !== undefined && "Focused on " + focus?.label}
            </p>
            <div className="bar">
              {[
                "Explain " + (focus?.label ?? "architecture"),
                "Impact and tests for " + focus?.label,
                "Authentication and session guard",
                "Architecture and API entry points",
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
          </>
        ) : (
          <>
            <select
              aria-label="Reviewed question"
              disabled={section !== undefined}
              className="pill w-full"
              value={topic}
              onChange={(e) => {
                select(Number(e.target.value));
                approve(false);
              }}
            >
              {topics.map(([question], j) => (
                <option key={j} value={j}>
                  {question}
                </option>
              ))}
            </select>
            <p>{ctx.question}</p>
            {ctx.snippets.map((s) => (
              <div key={s.id}>
                {s.id} · <Citation id={s.key} s={A} line={s.line} />
                <pre className="overflow-auto">{s.text}</pre>
              </div>
            ))}
            <p>
              Only this fixed question and the displayed sample excerpts go to Google. Unpaid
              submissions may be reviewed by people and used to improve products. Restricted to
              eligible adult professional users.
            </p>
            {user ? (
              <button className="pill" onClick={() => void check()}>
                Check eligibility and usage
              </button>
            ) : (
              <p>
                Sign in to check eligibility. Local evidence is available without an account.
              </p>
            )}
            {usage?.enabled && usage.version === version ? (
              <>
                <p>
                  {usage.model} · {usage.remainingDay} remaining today · {usage.remainingMinute}{" "}
                  this minute
                </p>
                <label>
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => approve(e.target.checked)}
                  />{" "}
                  I approve sending this question and these excerpts to Google.
                </label>
                <button className="pill" disabled={!consent} onClick={send}>
                  Send to Gemini
                </button>
              </>
            ) : (
              usage && <p>Live generation disabled. Review local sources above.</p>
            )}
          </>
        )}
      </fieldset>
      <p role="status">{notice}</p>
      {thread.messages
        .filter((m) => {
          if (local) return true;
          if (section !== undefined && m.question !== topics[section]?.[0]) return false;
          const index = topics.findIndex((t) => t[0] === m.question);
          if (!keys.length || index < 0 || (m.cache && m.cache !== keys[index])) return false;
          try {
            validate(
              { text: m.text, references: m.ids, insufficient: !m.ids.length },
              context(topics[index]!).snippets.map((s) => s.id),
            );
            return true;
          } catch {
            return false;
          }
        })
        .map((m, j) => (
          <article className="box stack" key={j}>
            <h3>{m.question}</h3>
            <ResponseText value={m.text} />
            {apply && m.ids.length > 0 && (
              <button
                className="pill"
                onClick={() =>
                  apply(
                    m.text +
                      " · " +
                      ctx.snippets
                        .filter((x) => m.ids.includes(x.id))
                        .map((x) => x.path + ":" + x.line)
                        .join(", "),
                  )
                }
              >
                Add cited explanation
              </button>
            )}
            <CopyButton value={m.text} label="Copy response" />
            {local
              ? m.proof.map(({ id, at, reason }) => {
                  const f = local.project.files.find(
                    (f) => f.id === at.file && f.path === at.path,
                  );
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
                })
              : m.ids.map((id) => {
                  const s = topics.flatMap((t) => context(t).snippets).find((x) => x.id === id);
                  return s ? <Citation key={id} id={s.key} line={s.line} s={A} /> : null;
                })}
          </article>
        ))}
    </section>
  );
}
