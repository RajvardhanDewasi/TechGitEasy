import { test, expect } from "@playwright/test";
import { archive } from "../archive";
test("source aliases, search, tabs, map, local position and mobile", async ({
  page,
  context,
}, info) => {
  test.setTimeout(110000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if ((r.url() + r.postData()).includes("privateSubject")) errors.push("source leak");
  });
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/workspace/import");
  const main = page.locator("main"),
    editor = main.locator(".monaco-host");
  const click = (name: string) =>
    main.getByRole("button", { name, exact: true }).click({ timeout: 30000 });
  await click("Upload ZIP");
  await page.getByLabel("Select archive").setInputFiles({
    name: "source.zip",
    mimeType: "application/zip",
    buffer: await archive({
      "a.ts":
        "import {privateSubject as calc} from './lib/math'\r\n// 😀\r\nexport function run(){ return calc() }",
      "lib/math.ts": "// math\n\n\nexport function privateSubject(){return 42}",
      "long.ts": "// first\n" + "// middle\n".repeat(130) + "// last",
      "other.ts": "export function privateSubject(){return 0}",
    }),
  });
  await click("Import ZIP");
  await click("Save local repository");
  await click("Open existing repository");
  await expect(main.getByText("Analysis complete · Saved locally")).toBeVisible({
    timeout: 45000,
  });
  await click("Code Explorer");
  await expect(editor).toBeVisible({ timeout: 30000 });
  await page.keyboard.press("Control+Shift+f");
  const search = main.getByLabel("Search repository text");
  await expect(search).toBeFocused();
  await main.getByLabel("Regex").check();
  // Even an uncached first query must not need a worker script download.
  await context.setOffline(true);
  const result = main
    .locator(".real-code section")
    .first()
    .getByText(/a.ts:3 ·/);
  try {
    const localWorker = page.waitForEvent("worker", {
      predicate: (worker) => worker.url().startsWith("blob:"),
      timeout: 10000,
    });
    await search.fill("calc[(]");
    await Promise.all([localWorker, expect(result).toBeVisible({ timeout: 10000 })]);
    await search.fill("[");
    await expect(main.getByText("Invalid regular expression.")).toBeVisible();
    await search.fill("privateSubject");
    await search.fill("calc[(]");
    await expect(result).toBeVisible();
  } finally {
    await context.setOffline(false);
  }
  await result.click();
  await expect(editor).toHaveAttribute("data-line", "3");
  await expect(main.locator(".source-occurrence").first()).toBeVisible();
  const call = editor
    .locator(".view-line")
    .filter({ hasText: "return" })
    .getByText("calc", { exact: true });
  await call.hover();
  await expect(main.getByRole("tooltip")).toContainText("privateSubject");
  await call.click({ button: "right" });
  await expect(main.getByRole("group", { name: "Source context actions" })).toBeVisible();
  await click("Dismiss");
  await call.click({ modifiers: ["Control"] });
  await expect(editor).toHaveAttribute("data-line", "4");
  await click("← Back");
  await call.click();
  await page.keyboard.press("Alt+F12");
  await expect(main.getByText("lib/math.ts:4 · Open definition")).toBeVisible();
  await click("Close peek");
  await call.click();
  await page.keyboard.press("F12");
  await expect(editor).toHaveAttribute("data-line", "4");
  await click("Pin lib/math.ts");
  await click("← Back");
  await expect(editor).toHaveAttribute("data-line", "3");
  await call.click();
  await page.keyboard.press("Shift+F12");
  await expect(main.locator("[data-references]")).toHaveAttribute("open", "");
  await click("Forward →");
  await click("Symbol in graph");
  await expect(main.locator(".import-map aside strong")).toHaveText("privateSubject", {
    timeout: 30000,
  });
  await click("View source");
  await expect(editor).toHaveAttribute("data-line", "4");
  await click("Close lib/math.ts");
  await click("Reopen");
  await click("Pin lib/math.ts");
  await page.keyboard.press("Control+p");
  await expect(main.getByLabel("Search filenames")).toBeFocused();
  await page.keyboard.press("Control+Shift+o");
  await expect(main.getByLabel("File symbols")).toBeFocused();
  await click("Copy source link");
  await expect(main.getByText(/Source link copied/)).toBeVisible();
  const url = await page.evaluate(() => navigator.clipboard.readText());
  expect(url).toMatch(/#code=[a-f0-9-]+\.\d+\.4\.\d+$/);
  await page.goto(url);
  await expect(editor).toHaveAttribute("data-line", "4", { timeout: 30000 });
  await expect(main.getByLabel("Unpin lib/math.ts")).toBeVisible();
  await main.locator(".source-work").screenshot({ path: info.outputPath("desktop.png") });
  const first = await editor.getAttribute("data-model");
  await main.getByLabel("Search filenames").fill("long.ts");
  await main.getByLabel("Search filenames").press("Enter");
  await expect(editor).not.toHaveAttribute("data-model", first!);
  await editor.locator(".view-line").first().click();
  await page.keyboard.press("Control+End");
  await expect(editor.locator(".view-lines")).toContainText("last");
  await click("← Back");
  await expect(editor).toHaveAttribute("data-line", "4");
  await click("Forward →");
  await expect(editor).toHaveAttribute("data-line", "132");
  await expect(editor.locator(".view-lines")).toContainText("last");
  await click("← Back");
  await page.setViewportSize({ width: 390, height: 820 });
  await click("Plain text");
  await expect(main.locator(".source-plain")).toContainText("42");
  await main.locator(".source-work").screenshot({ path: info.outputPath("phone.png") });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    390,
  );
  expect(errors).toEqual([]);
});
