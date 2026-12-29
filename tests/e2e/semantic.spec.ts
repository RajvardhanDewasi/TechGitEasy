import { test, expect } from "@playwright/test";
import { archive } from "../archive";
test("local semantic worker, navigation, persistence and cancellation", async ({ page }) => {
  test.setTimeout(120000);
  const issues: string[] = [];
  page.on("pageerror", (e) => issues.push(e.name));
  page.on("console", (m) => {
    if (m.type() === "error") issues.push(m.text().slice(0, 85));
  });
  let workers = 0;
  page.on("worker", () => workers++);
  page.on("request", (r) => {
    if ((r.url() + r.postData()).includes("onlyInZip")) issues.push("leak");
  });
  await page.goto("/workspace/import");
  await page.getByRole("button", { name: "Upload ZIP", exact: true }).click();
  await page.getByLabel("Select archive").setInputFiles({
    name: "analysis.zip",
    mimeType: "application/zip",
    buffer: await archive({
      "a.ts":
        "import {onlyInZip as calc} from './math'\nexport function start(){return calc()}\nunknown()",
      "math.ts": "// math\n\nexport function onlyInZip(){return 2}\nexport class Counter{}",
      "app/api/test/route.ts": "export function GET(){}",
      "invalid.ts": "const x = ;",
    }),
  });
  await page.getByRole("button", { name: "Import ZIP" }).click();
  await page.getByText("Save local repository").click({ timeout: 30000 });
  await page.getByText("Open existing repository").click();
  const main = page.locator("main");
  await expect(main.getByText("Analysis complete · Saved locally")).toBeVisible({
    timeout: 45000,
  });
  expect(workers).toBeGreaterThanOrEqual(2);
  await expect.poll(() => page.workers().length).toBe(0);
  const cdp = await page.context().newCDPSession(page);
  const before = await cdp.send("Runtime.getHeapUsage");
  await expect(main.getByRole("button", { name: /Functions/ })).toContainText("3");
  await expect(main.getByRole("button", { name: /Classes/ })).toContainText("1");
  await main.getByText(/Unresolved references ·/).click();
  await expect(main.getByText(/unknown\(\)/).first()).toBeVisible();
  await main.getByText("Code Explorer", { exact: true }).click();
  await main
    .getByRole("button", { name: /start · Function/ })
    .last()
    .click();
  await expect(page.locator(".monaco-host")).toHaveAttribute("data-line", "2", {
    timeout: 30000,
  });
  await main.getByText(/Imports ·/).click();
  await main.getByRole("button", { name: "Go to definition · onlyInZip" }).click();
  await expect(page.locator(".monaco-host")).toHaveAttribute("data-line", "3");
  await main.getByText(/Find references ·/).click();
  await main.getByRole("button", { name: /^a.ts:2 ·/ }).click();
  await expect(page.locator(".monaco-host")).toHaveAttribute("data-line", "2");
  await main.getByRole("button", { name: "API Explorer" }).click();
  await expect(main.getByText(/GET \/api\/test/)).toBeVisible();
  await main.getByText("Open handler · GET").click();
  await expect(page.locator(".monaco-host")).toHaveAttribute("data-line", "1");
  await page.goto("/workspace/repositories");
  async function restore(resume = false) {
    await page.reload();
    if (!resume) await page.getByRole("button", { name: /Open repository ·/ }).click();
    await expect(main.getByText("Restored local analysis")).toBeVisible({ timeout: 15000 });
  }
  await restore();
  await main.getByText("Reanalyze repository").click();
  await expect(main.getByText("Analysis complete · Saved locally")).toBeVisible();
  await main.getByText("Reanalyze repository").click();
  const started = performance.now();
  await main.getByText("Cancel analysis", { exact: true }).click();
  await expect.poll(() => page.workers().length).toBe(0);
  const latency = performance.now() - started;
  const after = await cdp.send("Runtime.getHeapUsage");
  console.log(
    "Renderer heap bytes and cancel ms",
    before.usedSize,
    after.usedSize,
    Math.round(latency),
  );
  await expect(main.getByText(/Analysis cancelled/)).toBeVisible();
  await restore(true);
  await expect(main.getByText(/Semantic analysis · partial/)).toBeVisible();
  expect(issues).toEqual([]);
});

test("memory-only analysis, syntax retry and no imported request", async ({ page }) => {
  const requests: string[] = [];
  await page.route("**/never-send", (route) => {
    requests.push("executed");
    return route.abort();
  });
  await page.goto("/workspace/import");
  await page.getByRole("button", { name: "Upload ZIP", exact: true }).click();
  await page.getByLabel("Select archive").setInputFiles({
    name: "volatile.zip",
    mimeType: "application/zip",
    buffer: await archive({ "src/main.js": "fetch('/never-send');function sum(){} sum()" }),
  });
  await page.getByRole("button", { name: "Import ZIP" }).click();
  await page.getByText("Explore in memory").click();
  const main = page.locator("main");
  await expect(main.getByText("Analysis complete · Memory only")).toBeVisible({
    timeout: 30000,
  });
  await main.getByText("Run syntax only").click();
  await expect(main.getByText("Semantic analysis · syntax-only")).toBeVisible();
  await expect(main.getByRole("button", { name: /Resolved calls/ })).toContainText("0");
  await page.goto("/workspace/repositories");
  await expect(page.getByRole("heading", { name: /Repositories/ }).first()).toBeVisible();
  await expect(page.getByRole("button", { name: /Open repository ·/ })).toHaveCount(0);
  expect(requests).toEqual([]);
});
