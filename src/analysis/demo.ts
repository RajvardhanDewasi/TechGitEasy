export type DemoFile = { path: string; source: string };
export type DemoFiles = readonly [DemoFile, DemoFile];

export const demoFiles = [
  {
    path: "portfolio.ts",
    source: `export function positionValue(
  shares: number,
  price: number,
): number {
  return shares * price;
}`,
  },
  {
    path: "summary.ts",
    source: `import { positionValue } from "./portfolio";

const shares = 12;
const price = 45;

export const total = positionValue(
  shares, price
);`,
  },
] as const satisfies DemoFiles;

export type AnalysisResult = {
  declaration: { file: string; name: string; line: number };
  dependency: { from: string; to: string; line: number; specifier: string };
};
