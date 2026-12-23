import { useState } from "react";
import { ArrowUpRight, BookOpen } from "lucide-react";
import { Logo } from "@/components/logo";
import { CodeBlock } from "@/components/ui/developer";
import { components, filename, type Id } from "./sample";
const examples: { question: string; answer: string; sources: [Id, number][] }[] = [
  {
    question: "How is the portfolio value calculated?",
    answer:
      "The calculation returns zero for a missing position. Otherwise it multiplies units by price. The summary service then subtracts the simulated fee.",
    sources: [
      ["value", 4],
      ["summary", 7],
    ],
  },
  {
    question: "Where is authentication handled?",
    answer:
      "The controller calls requireUser before requesting a summary. It rejects a missing session and returns the signed-in user’s ID.",
    sources: [
      ["controller", 5],
      ["auth", 2],
    ],
  },
  {
    question: "What calls this function?",
    answer:
      "getSummary uses the alias valueOf for calculatePortfolioValue. The portfolio test also calls it directly under the name total.",
    sources: [
      ["summary", 7],
      ["valueTest", 4],
    ],
  },
  {
    question: "Which tests should I run?",
    answer:
      "Start with portfolio.test.ts for the direct calculation. Then run summary.test.ts for the result after the fee. Keep the full suite for final verification.",
    sources: [
      ["valueTest", 4],
      ["summaryTest", 4],
    ],
  },
  {
    question: "How does the portfolio API work?",
    answer:
      "GET /portfolio is registered with portfolioController. It checks the session, calls getSummary and sends the result as JSON.",
    sources: [
      ["route", 4],
      ["controller", 6],
      ["summary", 5],
    ],
  },
];
export default function AssistantPreview() {
  const [index, ask] = useState(0);
  const [source, read] = useState<Id | null>(null);
  const example = examples[index]!;
  return (
    <div className="conversation">
      <div>
        <div className="mono-label">Try a sample question</div>
        {examples.map(({ question }, i) => (
          <button
            key={question}
            aria-pressed={index === i}
            onClick={() => {
              ask(i);
              read(null);
            }}
          >
            {question}
            <ArrowUpRight size={16} />
          </button>
        ))}
      </div>
      <div className="answer" key={index} aria-live="polite">
        <p className="question">{example.question}</p>
        <Logo variant="mark" />
        <p>{example.answer}</p>
        <div className="citations">
          {example.sources.map(([id, line]) => (
            <button
              key={id}
              aria-expanded={source === id}
              onClick={() => read(source === id ? null : id)}
            >
              <BookOpen size={14} />
              {filename(id)}:{line}
            </button>
          ))}
        </div>
        {source && (
          <CodeBlock
            highlightLine={example.sources.find(([id]) => id === source)?.[1]}
            file={components[source].path}
            code={components[source].code}
          />
        )}
        <small>Prewritten answer from the sample · No live AI requests</small>
      </div>
    </div>
  );
}
