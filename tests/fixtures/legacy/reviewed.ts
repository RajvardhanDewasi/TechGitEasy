import { A, entity, fileOf, excerpt } from "./sample/repository";
export const revision = "papertrade-a-v1",
  version = "grounded-1";
export const topics = [
  [
    "Explain the repository architecture and execution path.",
    "ui",
    "route",
    "controller",
    "summary",
  ],
  ["How does the authentication guard protect the controller?", "auth", "controller"],
  ["Explain the portfolio calculation and fee logic.", "value", "fee", "summary"],
  [
    "Which dependencies and tests could a portfolio edit affect?",
    "value",
    "summary",
    "controller",
    "valueTest",
    "summaryTest",
  ],
  [
    "Where should a new developer start tracing a portfolio request?",
    "route",
    "controller",
    "summary",
    "model",
  ],
] as const;
export function context(topic: (typeof topics)[number]) {
  const [question, ...ids] = topic;
  const snippets = ids.map((id) => ({
    id: "S-" + id,
    key: id,
    path: fileOf(A, id).path,
    line: entity(A, id).line,
    end: entity(A, id).end,
    text: excerpt(A, id),
  }));
  return { question, snippets };
}

export { repository } from "./sample/repository";
