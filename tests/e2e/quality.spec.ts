import { appConfig } from "../../src/config/app";
import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { archive } from "../archive";
test.skip(!appConfig.features.codeQuality, "Temporarily disabled in production");
test("local quality review, thresholds, reports and source evidence", async ({ page }) => {
  const main = page.locator("main");
  const click = (name: string) =>
    main.getByRole("button", { name, exact: true }).click({ timeout: 20000 });
  const leaks: string[] = [];
  page.on("request", (req) => {
    if (req.url().includes("/api/ai") || (req.url() + req.postData()).includes("privateBranch"))
      leaks.push("external");
  });
  await page.goto("/workspace/import");
  await click("Upload ZIP");
  await page.getByLabel("Select archive").setInputFiles({
    name: "review.zip",
    mimeType: "application/zip",
    buffer: await archive({
      "quality-report.ts": await readFile("src/analysis/quality-report.ts", "utf8"),
      "lib.ts": "// review\nexport function privateBranch(a:number){if(a)return 2;return 1}",
      "app.ts": "import {privateBranch} from './lib';privateBranch(2)",
    }),
  });
  await click("Import ZIP");
  await click("Save local repository");
  await click("Open existing repository");
  await expect(main.getByText("Analysis complete · Saved locally")).toBeVisible({
    timeout: 30000,
  });
  await page.goto("/workspace/repositories");
  await page.getByRole("button", { name: /Open repository ·/ }).click();
  await expect(main.getByText("Restored local analysis")).toBeVisible({ timeout: 15000 });
  await click("Code Quality");
  await main.getByText(/Methods and thresholds/).click();
  await main.getByLabel("Complexity >").fill("1");
  await main.getByLabel("Filter quality findings").fill("Complexity");
  await expect(main.locator("article").filter({ hasText: "privateBranch" })).toHaveCount(1);
  for (const format of ["Markdown", "JSON"]) {
    const download = page.waitForEvent("download");
    await click(format);
    const text = await readFile(await (await download).path(), "utf8");
    expect(text).toContain("privateBranch");
    if (format === "JSON")
      expect(JSON.parse(text).findings).toContainEqual(
        expect.objectContaining({ rule: "Complexity", value: 2 }),
      );
  }
  await main.getByRole("button", { name: /lib.ts:2:1 · privateBranch/ }).click();
  await expect(page.locator(".monaco-host")).toHaveAttribute("data-line", "2", {
    timeout: 20000,
  });
  await click("Code Quality");
  await main.getByText(/Methods and thresholds/).click();
  await main.getByLabel("Complexity >").fill("1");
  await main.getByLabel("Filter quality findings").fill("Complexity");
  await main
    .getByRole("article")
    .filter({ hasText: "privateBranch" })
    .getByRole("button", { name: "View in graph" })
    .click();
  await expect(main.locator(".react-flow__node").first()).toBeVisible({ timeout: 20000 });
  expect(leaks).toEqual([]);
});
