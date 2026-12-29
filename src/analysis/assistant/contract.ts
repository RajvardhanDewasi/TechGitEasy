import { z } from "zod";
import { revision } from "@/server/reviewed";
export { revision, topics, context } from "@/server/reviewed";
export const version = "grounded-1";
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
