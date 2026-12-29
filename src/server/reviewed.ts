import "server-only";
import type { Repository } from "@/lib/legacy";
// No repository revisions are approved for external processing.
export const repository: Repository | undefined = undefined;
export const topics: readonly (readonly string[])[] = [];
export const revision = "unavailable";
export function context(_topic: readonly string[]): {
  question: string;
  snippets: {
    id: string;
    key: string;
    path: string;
    line: number;
    end: number;
    text: string;
  }[];
} {
  void _topic;
  throw new Error("No approved repository context");
}
