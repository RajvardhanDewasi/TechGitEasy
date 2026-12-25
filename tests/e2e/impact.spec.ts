import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { archive } from "../archive";
test("real impact paths and saved two-revision comparison stay local", async ({
  page,
}, info) => {
  test.setTimeout(125000);
  const main = page.locator("main");
  const click = (name: string) =>
    main.getByRole("button", { name, exact: true }).click({ timeout: 15000 });
  const problems: string[] = [];
  page.on("pageerror", (e) => problems.push(e.message.slice(0, 150)));
  page.on("request", (r) => {
    if ((r.url() + r.postData()).includes("privateTotal")) problems.push("leak");
  });
  for (const old of [true, false]) {
    await page.goto("/workspace/import");
    await click("Upload ZIP");
    await page.getByLabel("Select archive").setInputFiles({
      name: "two.zip",
      mimeType: "application/zip",
      buffer: await archive({
        "lib.ts": old
          ? "export function privateTotal(){return 2}\nexport function fee(){return 3}"
          : "export function privateTotal(x=3){return x}",
        "main.ts": old
          ? "import {privateTotal,fee} from './lib'\nexport function run(){return privateTotal()+fee()}"
          : "import {privateTotal} from './lib'\nexport function run(){return privateTotal()}",
        "main.test.ts":
          "import {run} from './main'\nfunction check(){run()}\ntest('run',check)",
      }),
    });
    await click("Import ZIP");
    await main
      .getByRole("button", { name: /Save local repository|Save new snapshot/ })
      .click({ timeout: 30000 });
    await click("Open existing repository");
    await expect(main.getByText("Analysis complete · Saved locally")).toBeVisible({
      timeout: 45000,
    });
  }
  await click("Impact Analyzer");
  const review = main.locator(".review");
  await review.getByLabel("Find impact component").fill("privateTotal");
  await review.getByRole("button", { name: /privateTotal · Function/ }).click();
  await click("Trace impact");
  await expect(review.getByText("Impact analysis complete.")).toBeVisible({ timeout: 20000 });
  await expect(review.locator(".graph-card").first()).toBeVisible({ timeout: 20000 });
  await review.getByLabel("Impact evidence").selectOption("Runtime");
  await expect(review.locator("tbody tr")).toHaveCount(2);
  await review.getByLabel("Impact distance").selectOption("Direct");
  await expect(review.locator("tbody tr")).toHaveCount(1);
  await click("Trace impact");
  await expect(review.getByText("Restored local impact report.")).toBeVisible();
  await click("Open in architecture");
  await expect(main.locator(".import-map aside strong")).toHaveText("run", { timeout: 15000 });
  await click("Analyze impact");
  await review.getByLabel("Base snapshot").selectOption({ index: 1 });
  await review.getByRole("button", { name: "Compare snapshots" }).evaluate((el) => {
    const cancel = new MutationObserver(() => {
      const button = [...document.querySelectorAll("button")].find(
        (x) => x.textContent === "Cancel impact",
      );
      if (button) {
        cancel.disconnect();
        button.click();
      }
    });
    cancel.observe(document.body, { childList: true, subtree: true, characterData: true });
    (el as HTMLElement).click();
  });
  await expect(review.getByText("Cancelled. Previous results retained.")).toBeVisible();
  await click("Compare snapshots");
  await expect(review.getByRole("button", { name: "Trace fee" })).toBeVisible({
    timeout: 25000,
  });
  await expect(review.locator(".monaco-diff-editor")).toBeVisible({ timeout: 20000 });
  await expect(review.locator(".monaco-diff-editor .line-delete").first()).toBeVisible({
    timeout: 15000,
  });
  await click("Trace fee");
  await expect(review.getByRole("heading", { name: "Deleted · fee" })).toBeVisible({
    timeout: 20000,
  });
  await review.getByLabel("Impact evidence").selectOption("Runtime");
  await expect(review.locator("tbody tr")).toHaveCount(2);
  await review.locator("table").scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("paths.png") });
  await review.screenshot({ path: info.outputPath("impact.png") });
  await review
    .getByRole("button", { name: /main.ts:2 ·/ })
    .first()
    .click();
  await expect(main.locator(".monaco-host")).toHaveAttribute("data-line", "2", {
    timeout: 15000,
  });
  await click("Back to impact report");
  for (const format of ["JSON", "Markdown"]) {
    const download = page.waitForEvent("download");
    await click(format);
    const body = await readFile(await (await download).path(), "utf8");
    expect(body).toContain("fee");
    if (format === "JSON") {
      const parsed = JSON.parse(body);
      expect(parsed.sides[0].snapshot).not.toBe(parsed.sides[1].snapshot);
      expect(parsed.sides[1].findings).toHaveLength(0);
      expect(parsed.sides[0].findings[0].path[0].sites[0].at.line).toBe(2);
    }
  }
  await page.evaluate(() => {
    const watcher = new MutationObserver((records) => {
      for (const record of records)
        for (const item of record.addedNodes) {
          if (item instanceof HTMLIFrameElement && item.title === "Print impact report") {
            document.body.dataset.printReport =
              item.contentDocument?.body.textContent?.includes("fee") ? "verified" : "missing";
            watcher.disconnect();
          }
        }
    });
    watcher.observe(document.body, { childList: true });
  });
  await click("Print / PDF");
  await expect(page.locator("body")).toHaveAttribute("data-print-report", "verified");
  await page.setViewportSize({ width: 390, height: 810 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    390,
  );
  expect(problems).toEqual([]);
});
