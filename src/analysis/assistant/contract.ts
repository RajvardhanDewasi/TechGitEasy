import { z } from "zod";
import { A, entity, fileOf, excerpt } from "../sample/repository";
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
export const submission = z.strictObject({
  requestId: z.uuid(),
  snapshotId: z.literal(revision),
  approved: z.literal(true),
  question: z.string().min(1).max(2000),
  snippetIds: z.array(z.string()).min(1).max(12),
  hash: z.string().regex(/^[a-f0-9]{64}$/),
});
export const answer = z.strictObject({
  text: z
    .string()
    .trim()
    .min(1)
    .max(4000)
    .refine(
      (s) =>
        !/(https?:|www\.|javascript:|\bS-[a-z]|ghp_|sk-[a-z0-9]{12,}|\[S-|AIza|PRIVATE KEY)/i.test(
          s,
        ),
    ),
  references: z.array(z.string()).max(12),
  insufficient: z.boolean(),
});
export function validate(raw: unknown, ids: string[]) {
  const a = answer.parse(raw);
  if (a.insufficient)
    return {
      text: "Insufficient evidence. Inspect the local sources.",
      references: [],
      insufficient: true,
    };
  if (
    !a.references.length ||
    new Set(a.references).size !== a.references.length ||
    a.references.some((id) => !ids.includes(id))
  )
    throw Error("Invalid citations");
  return a;
}
export const status = z.object({
  enabled: z.boolean(),
  remainingDay: z.number(),
  remainingMinute: z.number(),
  model: z.string().optional(),
  version: z.string().optional(),
});
