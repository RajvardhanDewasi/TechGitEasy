import { field, escapeHtml } from "./doc-text";
export type Link = {
  from: string;
  to: string;
  relation: string;
  inferred: boolean;
  source: string;
  target: string;
};
export const diagrams = [
  "System architecture",
  "Module dependencies",
  "Function calls",
  "API request flows",
  "Database relationships",
  "Change impact paths",
];
export function diagram(title: string, links: Link[]) {
  const grouped = links.length > 18;
  const rows: Link[] = [],
    seen = new Set<string>();
  const label = (s: string) =>
    field(s)
      .replace(/[^\p{L}\p{N} ._/:()-]/gu, " ")
      .trim()
      .slice(0, 90) || "Unnamed";
  function group(path: string) {
    return path.split("/").slice(0, 2).join("/");
  }
  for (const link of links) {
    const from = label(grouped ? group(link.source) : link.from),
      to = label(grouped ? group(link.target) : link.to);
    const key = JSON.stringify([from, to, link.relation, link.inferred]);
    if (rows.length >= 18) break;
    if (seen.has(key)) continue;
    seen.add(key);
    if (rows.length < 18) rows.push({ ...link, from, to });
  }
  const note =
    (grouped ? "Grouped by path · " : "") +
    rows.length +
    " shown / " +
    links.length +
    " source links · dashed = inferred";
  const names = new Map<string, string>();
  function id(v: string) {
    if (!names.has(v)) names.set(v, "n" + names.size);
    return names.get(v) + '["' + v + '"]';
  }
  const lines = rows.map(
    (x) =>
      "  " +
      id(x.from) +
      (x.inferred ? " -.->|inferred " : " -->|") +
      label(x.relation) +
      "| " +
      id(x.to),
  );
  const mermaid =
    "flowchart LR\n  %% " + note + "\n" + (lines.join("\n") || '  empty["No supported links"]');
  const height = 112 + Math.max(1, rows.length) * 58;
  const text = (x: number, y: number, v: string, size = 14) =>
    '<text x="' +
    x +
    '" y="' +
    y +
    '" font-size="' +
    size +
    '" text-anchor="middle" fill="#183539">' +
    escapeHtml(v) +
    "</text>";
  function node(x: number, y: number, v: string) {
    const short = v.length > 32 ? v.slice(0, 13) + "…" + v.slice(-17) : v;
    return (
      "<g><title>" +
      escapeHtml(v) +
      '</title><rect x="' +
      x +
      '" y="' +
      y +
      '" width="282" height="42" rx="9" fill="#ecf8f6" stroke="#91c3ba"/>' +
      text(x + 141, y + 26, short, 13) +
      "</g>"
    );
  }
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' +
    escapeHtml(title) +
    '" viewBox="0 0 820 ' +
    height +
    '" font-family="system-ui,sans-serif"><rect width="100%" height="100%" fill="white"/>' +
    text(410, 32, title, 20) +
    text(410, 58, note, 13) +
    (rows
      .map((x, i) => {
        const y = 82 + 58 * i;
        return (
          node(10, y, x.from) +
          node(528, y, x.to) +
          '<path d="M292 ' +
          (y + 26) +
          'h228" stroke="#167b72" stroke-width="2" ' +
          (x.inferred ? 'stroke-dasharray="5 5"' : "") +
          '/><path d="M518 ' +
          (y + 20) +
          'l10 6 -10 6Z" fill="#167b72"/>' +
          text(410, y + 17, x.relation, 12)
        );
      })
      .join("") || text(410, 110, "No supported links")) +
    "</svg>";
  return { title, svg, mermaid };
}
