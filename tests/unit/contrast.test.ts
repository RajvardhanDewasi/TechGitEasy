import { readFileSync } from "node:fs";
import { it, expect } from "vitest";
const css = readFileSync("src/app/globals.css", "utf8");
function luminance(hex: string) {
  const channels = hex.slice(1).match(/../g);
  if (!channels) throw new Error("Expected sRGB hex token");
  return channels.reduce((total, pair, i) => {
    const n = parseInt(pair, 16) / 255;
    const linear = n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
    return total + linear * ([0.2126, 0.7152, 0.0722][i] ?? 0);
  }, 0);
}
it.each(["dark", "light"])("maintains text and control contrast on %s surfaces", (theme) => {
  const rule = theme === "dark" ? ":root" : ':root[data-theme="light"]';
  const body = css.split(rule)[1]?.split("}")[0] ?? "";
  const colors = Object.fromEntries(
    [...body.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6});/gi)].map((m) => [m[1], m[2]]),
  );
  function check(a: string, b: string, minimum = 4.5) {
    const x = luminance(colors[a]),
      y = luminance(colors[b]);
    expect(
      (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05),
      a + " on " + b,
    ).toBeGreaterThanOrEqual(minimum);
  }
  for (const bg of ["background", "surface", "elevated", "muted"]) {
    for (const fg of [
      "foreground",
      "muted-foreground",
      "quiet",
      "primary",
      "teal",
      "destructive",
      "info",
      "warning",
    ])
      check(fg, bg);
    check("input", bg, 3);
  }
  for (const bg of ["primary", "primary-hover", "destructive"]) check("primary-foreground", bg);
  for (const node of [
    "file",
    "function",
    "directory",
    "route",
    "database",
    "class",
    "external",
    "test",
  ])
    check("node-" + node, "canvas");
});
