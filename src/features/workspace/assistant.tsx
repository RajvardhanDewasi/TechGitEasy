import Chat from "./chat";
import { useAccount } from "@/features/account";
import { useState, useSyncExternalStore } from "react";
import { MessagesSquare, Send, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/fields";
import { CopyButton } from "@/components/ui/developer";
import { A, excerpt } from "@/analysis/sample/repository";
import { Citation } from "./tools";
type Answer = { question: string; answer: string; refs: [string, number][] };
const examples: Answer[] = [
  {
    question: "How does authentication work?",
    answer:
      "**Session guard** · The controller calls requireUser before reading the summary. A missing session throws. Session creation is outside this sample.",
    refs: [
      ["auth", 2],
      ["controller", 5],
    ],
  },
  {
    question: "Explain the repository architecture.",
    answer:
      "**Request path** · A React fetch appears to match GET /portfolio. That connection is inferred because the API base is unknown. The registered controller calls getSummary, which loads a position.",
    refs: [
      ["ui", 4],
      ["route", 4],
      ["controller", 6],
      ["summary", 6],
    ],
  },
  {
    question: "Where is portfolio value calculated?",
    answer:
      "**Calculation** · calculatePortfolioValue returns zero for a missing position and otherwise multiplies units by price. Snapshot A does not round the product.",
    refs: [
      ["value", 4],
      ["summary", 7],
    ],
  },
  {
    question: "What calls calculatePortfolioValue?",
    answer:
      "**Direct callers** · getSummary calls it through valueOf. The portfolio test uses the alias total.",
    refs: [
      ["summary", 7],
      ["valueTest", 4],
    ],
  },
  {
    question: "Which tests cover portfolio calculations?",
    answer:
      "**Static evidence only** · The portfolio test calls the calculation. The summary test reaches it through getSummary. No runtime coverage is available.",
    refs: [
      ["valueTest", 4],
      ["summaryTest", 4],
      ["summary", 7],
    ],
  },
  {
    question: "What could be affected by changing this function?",
    answer:
      "**Potential effects** · A change to calculatePortfolioValue can reach getSummary, the controller and GET /portfolio. PortfolioCard is an inferred consumer. Verify both tests.",
    refs: [
      ["summary", 7],
      ["controller", 6],
      ["route", 4],
      ["ui", 4],
      ["summaryTest", 4],
      ["valueTest", 4],
    ],
  },
];
type Message = { text: string; reply?: Answer };
const subscribe = () => () => {};
export default function Assistant() {
  // An editable server-rendered draft could be lost before React attaches its handlers.
  const interactive = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const [threads, save] = useState<Message[][]>([[]]),
    [index, choose] = useState(0),
    [draft, write] = useState("");
  const { scope } = useAccount();
  const [live, toggle] = useState(false);
  const thread = threads[index]!;
  function update(next: Message[]) {
    save(threads.map((t, i) => (i === index ? next : t)));
    write("");
  }
  function send(text: string) {
    const clean = text.trim();
    if (!clean) return;
    const reply = examples.find(
      (x) =>
        x.question.toLowerCase().replace("?", "") === clean.toLowerCase().replace(/\?$/, ""),
    );
    update([{ text: clean, reply }, ...thread]);
  }
  return (
    <div className="stack">
      <button className="pill" onClick={() => toggle(!live)}>
        {live ? "Return to sample assistant" : "Review Gemini sample questions"}
      </button>
      {live ? (
        <Chat key={scope} />
      ) : (
        <div className="browser-grid">
          <div className="box stack">
            <Button
              variant="outline"
              onClick={() => {
                save([[], ...threads]);
                choose(0);
                write("");
              }}
            >
              <Plus size={16} />
              New conversation
            </Button>
            <div>
              {threads.map((t, i) => (
                <button
                  key={i}
                  className="row"
                  aria-pressed={index === i}
                  onClick={() => {
                    choose(i);
                    write("");
                  }}
                >
                  {t.at(-1)?.text.slice(0, 48) || "New conversation"}
                </button>
              ))}
            </div>
            <p>Page memory only · PaperTrade A</p>
          </div>
          <section className="stack">
            <div className="bar spread">
              <h2 className="bar">
                <MessagesSquare className="text-primary" size={19} />
                Sample Assistant · Offline examples
              </h2>
              {!!thread.length && (
                <button className="jump" onClick={() => update([])}>
                  Clear conversation
                </button>
              )}
            </div>
            <p>
              Choose a prewritten question or enter its text. The latest exchange appears first.
              Nothing is sent.
            </p>
            <div className="box">
              <Textarea
                disabled={!interactive}
                aria-label="Ask a sample question"
                placeholder="Ask about PaperTrade…"
                value={draft}
                maxLength={500}
                rows={2}
                onChange={(e) => write(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    send(draft);
                  }
                }}
              />
              <div className="bar spread mt-3">
                <code>PaperTrade / A</code>
                <Button disabled={!draft.trim()} onClick={() => send(draft)}>
                  Send <Send size={15} />
                </Button>
              </div>
            </div>
            <div aria-live="polite">
              {thread.map(({ text, reply }, i) => (
                <article data-tour="answer" className="box mb-3" key={thread.length - i}>
                  <h3>{text}</h3>
                  {reply ? (
                    <>
                      <p className="my-3">
                        {reply.answer.split("**").map((x, j) =>
                          j % 2 ? (
                            <strong key={j} className="text-primary">
                              {x}
                            </strong>
                          ) : (
                            x
                          ),
                        )}
                      </p>
                      <div className="snippet">
                        <CopyButton value={excerpt(A, reply.refs[0]![0])} label="Copy code" />
                        <pre>
                          {excerpt(A, reply.refs[0]![0])
                            .split(/(function|const|return|export|async|await)/g)
                            .map((x, j) =>
                              j % 2 ? (
                                <span className="keyword" key={j}>
                                  {x}
                                </span>
                              ) : (
                                x
                              ),
                            )}
                        </pre>
                      </div>
                      <div className="bar mt-4">
                        {reply.refs.map(([id, line]) => (
                          <Citation key={id} id={id} line={line} s={A} />
                        ))}
                      </div>
                    </>
                  ) : (
                    <p>This demo only answers the listed questions. Try one below.</p>
                  )}
                </article>
              ))}
            </div>
            <h3>{thread.length ? "Suggested follow-ups" : "Suggested questions"}</h3>
            <div className="bar">
              {examples
                .filter((x) => thread[0]?.reply !== x)
                .map((x) => (
                  <button
                    className="pill"
                    data-tour={
                      x.question === "Where is portfolio value calculated?"
                        ? "question"
                        : undefined
                    }
                    key={x.question}
                    onClick={() => send(x.question)}
                  >
                    {x.question}
                  </button>
                ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
