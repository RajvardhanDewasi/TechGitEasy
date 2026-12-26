// Restricted Markdown: headings, list items and paragraphs. Raw HTML, links and
// user-authored diagram directives never pass through to a renderer.
export const escapeHtml = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
const privateLine =
  /-----\s*(BEGIN|END)|(?:password|passwd|private.?key|secret|api.?key|access.?token|authorization|credential|(?:token|auth|key)\s*[:=]|connection.?string|bearer|cookie|\.env\b)|(?:gh[pousr]_|github_pat_|AIza|AKIA|sk-)[\w-]{8,}|[\w.+-]{1,80}@[\w.-]+\.[a-z]+|:\/\/|(?:^|\s)(?:\/(?:home|Users)\/|[A-Z]:[\\/])|eyJ[\w-]+\.[\w-]+\./i;
export function clean(s: string) {
  return s
    .replace(/\r\n?/g, "\n")
    .replace(/-----BEGIN[^\n]*-----[\s\S]*?(?:-----END[^\n]*-----|$)/g, "[withheld]")
    .split("\n")
    .map((line) => {
      const v = line.replace(/[\p{Cc}\p{Cf}]/gu, " ");
      if (privateLine.test(v)) return "Sensitive content withheld.";
      return v
        .replace(
          /[<>\x60[\]\\!&]/g,
          (c) => ({ "<": "‹", ">": "›", "[": "(", "]": ")", "&": "and", "!": "！" })[c] ?? "'",
        )
        .replace(/^\s*(?:~~~|:::|%%)/, "");
    })
    .join("\n");
}
export const field = (s: string) => clean(s.slice(0, 300).replace(/\s+/g, " ")).trim();
export const printStyle =
  "body{margin:0 auto;max-width:49rem;padding:2rem;font:15px/1.55 system-ui;color:#182634;background:white;overflow-wrap:anywhere}h1,h2,h3{line-height:1.2;break-after:avoid;color:#123938}h2{margin-top:1.7em;border-bottom:1px solid #b8ceca;padding-bottom:.4em}p,li{orphans:3;widows:3}li{margin:.35em 0 .35em 1em}h1{border-top:5px solid #167b72;padding-top:.7em}nav{margin:1.5em 0;padding:1em;background:#edf6f4;columns:2;break-inside:avoid;border-block:1px solid #b8ceca}nav strong{display:block;column-span:all;margin-bottom:.45em}nav a{break-inside:avoid}@media screen and (max-width:490px){nav{columns:1}body{padding:1rem}}a{color:#006b61;display:block}svg{width:100%;height:auto}figure{margin:0;break-inside:avoid}@page{size:A4;margin:18mm 16mm}@media print{body{padding:0;font-size:10pt}nav{background:white}a{color:inherit;text-decoration:none}h1{font-size:22pt}figure{break-before:page}}";
export function html(md: string, figures: string[] = []) {
  const toc: string[] = [];
  let list = false;
  const body = clean(md)
    .split("\n")
    .map((line, i) => {
      const text = escapeHtml(line);
      const bullet = /^[-*] /.test(line);
      const prefix = list !== bullet ? (bullet ? "<ul>" : "</ul>") : "";
      list = bullet;
      if (bullet) return prefix + "<li>" + text.slice(2) + "</li>";
      const h = /^(#{1,3}) (.+)/.exec(text);
      if (!h) return prefix + (text ? "<p>" + text + "</p>" : "");
      const level = h[1]!.length;
      if (level === 2) toc.push('<a href="#s' + i + '">' + h[2] + "</a>");
      return prefix + "<h" + level + ' id="s' + i + '">' + h[2] + "</h" + level + ">";
    })
    .join("");
  const position = body.indexOf("<h2 ");
  return (
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'"><title>Repository documentation</title><style>' +
    printStyle +
    "</style></head><body>" +
    (position < 0
      ? body
      : body.slice(0, position) +
        "<nav><strong>Contents</strong>" +
        toc.join("") +
        "</nav>" +
        body.slice(position)) +
    (list ? "</ul>" : "") +
    figures.map((svg) => "<figure>" + svg + "</figure>").join("") +
    "</body></html>"
  );
}
