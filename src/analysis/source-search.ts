export type Search = {
  query: string;
  exact: boolean;
  word: boolean;
  regex: boolean;
  files: { path: string; code: string }[];
};
export type Match = {
  path: string;
  line: number;
  column: number;
  before: string;
  match: string;
  after: string;
};
export type SearchReply =
  { type: "READY" } | { type: "RESULT"; matches: Match[] } | { type: "INVALID" };

export function searchText({ query, exact, word, regex, files }: Search) {
  if (!query || query.length > 120) throw Error("Query length");
  const body = regex ? query : query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const boundary = "[\\p{L}\\p{N}\\p{M}_$]";
  // Validate before wrapping so a broken class cannot consume the boundary.
  if (regex && word) new RegExp(body, "u");
  const pattern = new RegExp(
    word ? "(?<!" + boundary + ")(?:" + body + ")(?!" + boundary + ")" : body,
    exact ? "u" : "iu",
  );
  const hits: Match[] = [];
  for (const { path, code } of files) {
    let line = 0;
    for (const text of code.split(/\r\n?|\n/)) {
      line++;
      const m = pattern.exec(text);
      if (!m?.[0]) continue;
      hits.push({
        path,
        line,
        column: m.index + 1,
        before: text.slice(Math.max(0, m.index - 45), m.index),
        match: m[0].slice(0, 120),
        after: text.slice(m.index + m[0].length, m.index + m[0].length + 50),
      });
      if (hits.length === 100) return hits;
    }
  }
  return hits;
}
