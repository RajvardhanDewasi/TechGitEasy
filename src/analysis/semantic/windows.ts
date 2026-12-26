import ts from "typescript";
import type { Records, Span } from "./model";

// Intern exact tokens. A hash only selects a bucket, never establishes equality.
export function windows(
  out: Records,
  span: (sf: ts.SourceFile, start: number, end: number) => Span,
) {
  const ids = new Map<string, number>();
  const seen = new Map<
    number,
    { tokens: number[]; i: number; sf: ts.SourceFile; start: number; end: number }
  >();
  let count = 0,
    pairs = 0;
  return (sf: ts.SourceFile) => {
    const scanner = ts.createScanner(
      ts.ScriptTarget.Latest,
      false,
      sf.languageVariant,
      sf.text,
    );
    const comments = new Set<number>(),
      tokens: number[] = [],
      starts: number[] = [];
    let next = 0;
    for (let k = scanner.scan(); k !== ts.SyntaxKind.EndOfFileToken; k = scanner.scan()) {
      const start = scanner.getTokenStart(),
        end = scanner.getTextPos();
      if (
        k === ts.SyntaxKind.SingleLineCommentTrivia ||
        k === ts.SyntaxKind.MultiLineCommentTrivia
      ) {
        const last = sf.getLineAndCharacterOfPosition(end).line;
        for (let l = sf.getLineAndCharacterOfPosition(start).line; l <= last; l++)
          comments.add(l);
      }
      if (k <= ts.SyntaxKind.LastTriviaToken) continue;
      if (++count > 200000 || pairs >= 500) {
        out.limited = true;
        continue;
      }
      const text = scanner.getTokenText();
      if (!ids.has(text)) ids.set(text, ids.size + 1);
      tokens.push(ids.get(text)!);
      starts.push(start);
      const i = tokens.length - 40;
      if (i < next) continue;
      let hash = 0;
      for (let j = i; j < i + 40; j++) hash = (Math.imul(hash, 31) + tokens[j]!) | 0;
      const old = seen.get(hash);
      if (!old) {
        seen.set(hash, { tokens, i, sf, start: starts[i]!, end });
        continue;
      }
      if (old.sf === sf && old.end > starts[i]!) continue;
      let equal = true;
      for (let j = 0; j < 40; j++)
        if (tokens[i + j] !== old.tokens[old.i + j]) {
          equal = false;
          break;
        }
      if (!equal) {
        out.limited = true;
        continue;
      }
      (out.observations ??= []).push({
        at: span(sf, starts[i]!, end),
        match: span(old.sf, old.start, old.end),
      });
      pairs++;
      next = i + 40;
    }
    return {
      comments: comments.size,
      lines: sf.getLineStarts().length,
      bytes: new TextEncoder().encode(sf.text).length,
    };
  };
}
