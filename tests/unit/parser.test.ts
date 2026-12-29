import { expect, it } from "vitest";
import { demoFiles } from "../fixtures/legacy/demo";
import { parseDemo } from "../fixtures/legacy/parse-demo";

it("links the exact exported declaration to its named import", () => {
  expect(parseDemo(demoFiles)).toEqual({
    declaration: { file: "portfolio.ts", line: 1, name: "positionValue" },
    dependency: { from: "summary.ts", to: "portfolio.ts", line: 1, specifier: "./portfolio" },
  });
});
it("derives changed names, paths and lines from syntax without executing source", () => {
  expect(
    parseDemo([
      { path: "math.ts", source: 'throw new Error("do not run");\nexport function cost(){}' },
      { path: "view.ts", source: '// comment\n\nimport {cost as price} from "./math"' },
    ]),
  ).toEqual({
    declaration: { file: "math.ts", name: "cost", line: 2 },
    dependency: { from: "view.ts", to: "math.ts", line: 3, specifier: "./math" },
  });
});
it.each([
  'import {other} from "./portfolio"',
  'import {positionValue} from "./wrong"',
  'import type {positionValue} from "./portfolio"',
  '// import {positionValue} from "./portfolio"',
])("rejects unsupported evidence %s", (source) => {
  expect(() => parseDemo([demoFiles[0], { path: "summary.ts", source }])).toThrow(
    "No matching",
  );
});
it("does not accept malformed TypeScript", () => {
  expect(() =>
    parseDemo([
      { path: "portfolio.ts", source: "export function positionValue( {" },
      demoFiles[1],
    ]),
  ).toThrow("Invalid TypeScript");
});
