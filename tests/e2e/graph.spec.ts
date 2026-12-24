import { test, expect } from "@playwright/test";
import { archive } from "../archive";
test("imported graph, reverse paths, cycles, source sites and cancellation", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.name));
  page.on("request", (r) => {
    if ((r.url() + r.postData()).includes("privateGraphLeaf")) errors.push("leak");
  });
  await page.goto("/workspace/import");
  const main = page.locator("main");
  await page.getByRole("button", { name: "Upload ZIP" }).click();
  await page.getByLabel("Select archive").setInputFiles({
    name: "graph.zip",
    mimeType: "application/zip",
    buffer: await archive({
      "a.ts": "import {middle} from './b'\nexport function entry(){middle()}",
      "b.ts":
        "import {privateGraphLeaf} from './c'\n\nexport function middle(){privateGraphLeaf()}",
      "c.ts": "import {middle} from './b'\nexport function privateGraphLeaf(){middle()}",
      "isolated.ts": "import './missing';",
    }),
  });
  await main.getByRole("button", { name: "Import ZIP" }).click();
  await main.getByText("Save local repository").click({ timeout: 20000 });
  await main.getByText("Open existing repository").click();
  const stats = main.getByTestId("graph-stats");
  await expect(stats).toContainText("3 imports · 3 calls · 1 module cycle · 1 call cycle", {
    timeout: 30000,
  });
  const initial = await stats.innerText();
  await main.getByText("Inspect dependencies →").click();
  await main.getByText("Module cycles · 1").click();
  await expect(main.getByText("2 mutually reachable nodes").first()).toBeVisible();
  await main.getByLabel("Search graph nodes").fill("privateGraphLeaf");
  await main.getByRole("button", { name: /^privateGraphLeaf · Function/ }).click();
  await main.getByLabel("Direction", { exact: true }).selectOption("in");
  await main.getByLabel("Relationship", { exact: true }).selectOption("CALLS");
  await main.getByLabel("Traversal depth").selectOption("Infinity");
  await main.getByText(/Path · entry · 2 hops/).click();
  await expect(main.getByText("Shortest path")).toBeVisible();
  await main
    .getByRole("button", { name: /^b.ts:3 · runtime/ })
    .first()
    .click();
  await expect(main.locator(".monaco-host")).toHaveAttribute("data-line", "3", {
    timeout: 30000,
  });
  await main.getByRole("button", { name: "Overview", exact: true }).click();
  await main.getByText("Reanalyze repository").click();
  await main.getByText("Cancel analysis", { exact: true }).click();
  await page.goto("/workspace/repositories");
  await page.getByRole("button", { name: /Open repository ·/ }).click();
  await expect(stats).toHaveText(initial, { useInnerText: true });
  await expect(main).not.toContainText("PaperTrade");
  expect(errors).toEqual([]);
});
