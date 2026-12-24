import type { Scene, Point, Item } from "@/analysis/graph/scene";
import type { Graph } from "@/analysis/graph/build";
export function tone(kind: string) {
  switch (kind) {
    case "Directory":
      return "directory";
    case "Test":
      return "test";
    case "File":
      return "file";
    case "API":
      return "route";
    case "Database":
      return "database";
    case "Class":
    case "Interface":
    case "Type":
    case "Enum":
      return "class";
    default:
      return "function";
  }
}
export function card(g: Graph, item: Item) {
  const n = g.nodes[item.members[0]!]!;
  return {
    name:
      item.dir ??
      (n.kind === "File" || n.kind === "Test" ? n.at.path.split("/").at(-1)! : n.label),
    kind: item.dir ? "Directory" : n.kind,
  };
}
type Rect = Point & { w: number; h: number };
export function overlaps(a: Rect, b: Rect) {
  return (
    a.x < b.x + b.w + 5 && a.x + a.w + 5 > b.x && a.y < b.y + b.h + 5 && a.y + a.h + 5 > b.y
  );
}
export function lines(g: Graph, s: Scene, horizontal: boolean) {
  const boxes: Rect[] = Object.values(s.positions).map((p) => ({ ...p, w: 236, h: 64 }));
  const counts = new Map<string, number>();
  return s.wires.map((w) => {
    const a = s.positions[w.from]!,
      b = s.positions[w.to]!,
      edge = g.edges[w.ids[0]!]!;
    const label = edge.type + (w.ids.length > 1 ? " ×" + w.ids.length : "");
    const k = w.from + "-" + w.to,
      offset = (counts.get(k) ?? 0) * 28;
    counts.set(k, (counts.get(k) ?? 0) + 1);
    const x = a.x + (horizontal ? 236 : 118),
      y = a.y + (horizontal ? 32 : 64),
      u = b.x + (horizontal ? 0 : 118),
      v = b.y + (horizontal ? 32 : 0);
    const back = horizontal ? u <= x : v <= y;
    let cx = (x + u) / 2,
      cy = (y + v) / 2;
    let path: string;
    if (back) {
      if (horizontal) {
        cy = Math.min(y, v) - 67 - offset;
        path = `M${x} ${y} C${x + 62} ${y} ${x + 62} ${cy} ${x} ${cy} L${u} ${cy} C${u - 62} ${cy} ${u - 62} ${v} ${u} ${v}`;
      } else {
        cx = Math.max(x, u) + 144 + offset;
        path = `M${x} ${y} C${x} ${y + 44} ${cx} ${y + 44} ${cx} ${y} L${cx} ${v} C${cx} ${v - 44} ${u} ${v - 44} ${u} ${v}`;
      }
    } else {
      if (horizontal) cy += offset;
      else cx += offset;
      path = horizontal
        ? `M${x} ${y} C${cx} ${y} ${cx} ${cy} ${cx} ${cy} S${cx} ${v} ${u} ${v}`
        : `M${x} ${y} C${x} ${cy} ${cx} ${cy} ${cx} ${cy} S${u} ${cy} ${u} ${v}`;
    }
    const rect = { x: cx - 61, y: cy - 10, w: 122, h: 20 };
    const show = !boxes.some((box) => overlaps(box, rect));
    if (show) boxes.push(rect);
    const color = w.path
      ? "primary"
      : w.cycle
        ? "node-directory"
        : w.distance === 1
          ? "primary"
          : w.distance
            ? "node-file"
            : edge.layer === "type"
              ? "node-class"
              : "edge";
    const dash =
      edge.layer === "inferred"
        ? "7 5"
        : edge.layer === "type"
          ? "2 4"
          : edge.layer === "structure"
            ? "10 3 2 3"
            : "";
    const arrow = horizontal
      ? `${u},${v} ${u - 9},${v - 5} ${u - 9},${v + 5}`
      : `${u},${v} ${u - 5},${v - 9} ${u + 5},${v - 9}`;
    return {
      path,
      arrow,
      show,
      label,
      cx,
      cy,
      color,
      dash,
      width: w.path ? 4 : w.distance === 1 ? 3 : 1.7,
    };
  });
}
export type Line = ReturnType<typeof lines>[number];
function escapeXml(text: string) {
  return text
    .replace(/[\p{Cc}\p{Cf}]/gu, " ")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
function save(blob: Blob, ext: string) {
  const url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = "architecture." + ext;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
export async function exportMap(
  format: string,
  g: Graph,
  s: Scene,
  art: Line[],
  root: HTMLElement,
) {
  if (format === "JSON") {
    save(
      new Blob(
        [
          JSON.stringify({
            snapshot: g.snapshot,
            version: g.version,
            nodes: s.items.map((m) => ({
              ...m,
              position: s.positions[m.id],
              vertices: m.members.map((i) => g.nodes[i]),
            })),
            edges: s.wires.map((w) => ({ ...w, records: w.ids.map((i) => g.edges[i]) })),
          }),
        ],
        { type: "application/json" },
      ),
      "json",
    );
    return;
  }
  const style = getComputedStyle(root);
  const color = (name: string) => style.getPropertyValue("--" + name).trim();
  const positions = Object.values(s.positions);
  const x = Math.min(...positions.map((p) => p.x)) - 120,
    y = Math.min(...positions.map((p) => p.y)) - 120;
  const w = Math.ceil(Math.max(...positions.map((p) => p.x)) + 420 - x),
    h = Math.ceil(Math.max(...positions.map((p) => p.y)) + 185 - y);
  const scale = Math.min(2, 8192 / w, 8192 / h, Math.sqrt(16000000 / (w * h)));
  const width = Math.max(1, Math.round(w * scale)),
    height = Math.max(1, Math.round(h * scale));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${x} ${y} ${w} ${h}" font-family="monospace"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color("canvas")}"/>${art.map((l) => `<path d="${l.path}" fill="none" stroke="${color(l.color)}" stroke-width="${l.width}" stroke-dasharray="${l.dash || "none"}"/><polygon points="${l.arrow}" fill="${color(l.color)}"/>`).join("")}${art
    .filter((l) => l.show)
    .map(
      (l) =>
        `<rect x="${l.cx - 61}" y="${l.cy - 10}" width="122" height="20" fill="${color("canvas")}"/><text x="${l.cx}" y="${l.cy + 4}" font-size="11" fill="${color(l.color)}" text-anchor="middle">${escapeXml(l.label)}</text>`,
    )
    .join("")}${s.items
    .map((m) => {
      const p = s.positions[m.id]!,
        { kind, name } = card(g, m);
      return `<g transform="translate(${p.x},${p.y})"><rect width="236" height="64" rx="10" stroke="${color("node-" + tone(kind))}" fill="${color("elevated")}"/><text x="14" y="24" font-size="12" fill="${color("node-" + tone(kind))}">${escapeXml(kind)}</text><text x="14" y="46" font-size="12" fill="${color("foreground")}">${escapeXml(Array.from(name).slice(0, 26).join(""))}</text></g>`;
    })
    .join("")}</svg>`;
  const blob = new Blob([svg], { type: "image/svg+xml" });
  if (format === "SVG") {
    save(blob, "svg");
    return;
  }
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    canvas.getContext("2d")!.drawImage(img, 0, 0);
    const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve));
    if (!png) throw Error("Encoding failed");
    save(png, "png");
  } finally {
    URL.revokeObjectURL(url);
  }
}
