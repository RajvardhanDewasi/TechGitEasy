import { expect, test } from "@playwright/test";

test("runs the two-file analysis in a dedicated browser worker", async ({
  page,
  baseURL,
}, testInfo) => {
  const problems: string[] = [];
  const external: string[] = [];
  const workers: string[] = [];
  page.on("worker", (worker) => workers.push(worker.url()));
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (msg) => {
    if (msg.type() === "error" || /hydration|did not match/i.test(msg.text()))
      problems.push(msg.text());
  });
  page.on("request", (request) => {
    if (/^https?:/.test(request.url()) && new URL(request.url()).origin !== baseURL)
      external.push(request.url());
  });
  await page.goto("/sandbox");
  await expect(page.getByRole("heading", { name: "Analysis sandbox" })).toBeVisible();
  const run = page.getByRole("button", { name: "Run analysis" });
  await expect(run).toBeVisible();
  await page.getByRole("button", { name: "Use light theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByRole("button", { name: "Use dark theme" }).click();
  await page.screenshot({ path: testInfo.outputPath("initial.png"), fullPage: true });
  expect(workers).toHaveLength(0);
  await run.click();
  const output = page.getByRole("region", { name: "Worker output" });
  await expect(output.getByText("Analysis complete")).toBeVisible({ timeout: 30000 });
  expect(workers).toHaveLength(1);
  await expect(output.getByText("positionValue()")).toBeVisible();
  await expect(output.getByText("portfolio.ts · Line 1")).toBeVisible();
  await expect(output.getByText("summary.ts", { exact: true })).toBeVisible();
  await expect(output.getByText("portfolio.ts", { exact: true })).toBeVisible();
  await expect(output.getByText("./portfolio", { exact: true })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Run again" }).click();
  await expect(output.getByText("Analysis complete")).toBeVisible();
  expect(workers).toHaveLength(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    390,
  );
  await page.screenshot({ path: testInfo.outputPath("mobile.png"), fullPage: true });
  expect(external).toEqual([]);
  expect(problems).toEqual([]);
});

test("shows a custom missing page", async ({ page }) => {
  const response = await page.goto("/missing");
  expect(response?.status()).toBe(404);
  await expect(page.getByText("Page not found")).toBeVisible();
});
