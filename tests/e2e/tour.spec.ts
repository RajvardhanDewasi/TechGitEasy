import { archive, fixture } from "../archive";
import { test, expect } from "@playwright/test";
test.describe.configure({ mode: "parallel" });
for (const width of [1366, 390]) {
  test("PaperTrade guided workflow at " + width, async ({ page }) => {
    test.setTimeout(100000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("request", (r) => {
      if (r.url().includes("/api/ai") || r.url().includes("generativelanguage"))
        errors.push(r.url());
    });
    await page.setViewportSize({ width, height: width === 390 ? 844 : 850 });
    if (width === 390) {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.addInitScript(() => localStorage.setItem("techgiteasy-theme", "light"));
    }
    await page.goto("/");
    const tour = page.locator("dialog.tour");
    const button = (name: string) => tour.getByRole("button", { name, exact: true });
    const next = () => button("Next").click({ timeout: 15000 });
    const demo = page.frameLocator("dialog iframe");
    const target = (name: string) => demo.locator('[data-tour="' + name + '"]');
    const snap = async (name: string) => {
      await expect(tour.locator(".tour-ring")).toBeVisible();
      await expect(tour.locator(".tour-card")).toBeInViewport({ ratio: 0.98 });
      await tour.locator(".tour-ring").evaluate(async (e) => {
        await Promise.allSettled(e.getAnimations().map((a) => a.finished));
      });
      await page.screenshot({ path: "test-results/tour-" + width + "-" + name + ".png" });
    };
    await page.getByRole("button", { name: "Take Interactive Tour" }).click();
    await expect(tour).toContainText("Welcome to TechGitEasy");
    await next();
    await button("Show source structure").click();
    await expect(tour).toContainText("Compare file counts");
    await button("Previous").click();
    await expect(tour).toContainText("Welcome");
    await next();
    await next();
    await expect(tour).toContainText("Nodes represent");
    await snap("graph");
    await expect(button("Next")).toBeDisabled();
    if (width === 390) await target("valuation").click();
    else {
      await button("Previous").press("Tab");
      await expect(demo.locator('.react-flow__node[data-id="value"]')).toBeFocused();
      await page.keyboard.press("Enter");
    }
    await expect(tour).toContainText("You selected");
    await next();
    await expect(tour).toContainText("Read lines");
    await expect(target("source")).toContainText("calculatePortfolioValue");
    await snap("source");
    await page.reload();
    await expect(tour).toContainText("Read lines", { timeout: 12000 });
    await next();
    await expect(tour).toContainText("Select Compare");
    await target("compare").click();
    await expect(target("change")).toContainText("After");
    await expect(tour).toContainText("Compare the highlighted");
    await snap("diff");
    await next();
    await expect(tour).toContainText("Trace incoming");
    await snap("impact");
    await next();
    await expect(target("tests")).toContainText("High");
    await next();
    await expect(tour).toContainText("Select the highlighted");
    await target("question").click();
    await expect(target("answer")).toContainText("does not round");
    await expect(tour).toContainText("Check the explanation");
    await snap("assistant");
    await target("answer").locator("a").first().click();
    await expect(button("Return to step")).toBeVisible();
    await next();
    await expect(tour).toContainText("generates Markdown");
    await snap("docs");
    const download = page.waitForEvent("download");
    await target("documentation")
      .locator("button.pill")
      .filter({ hasText: "Markdown" })
      .click();
    const file = await download;
    expect((await (await file.createReadStream()).toArray()).join("")).toContain("PaperTrade");
    expect(file.suggestedFilename()).toMatch(/\.md$/);
    await next();
    await expect(tour).toContainText("Step 10 of 10");
    if (width === 390) {
      await button("Replay Tour").click();
      await button("Skip").click();
    } else await button("Finish").click();
    await expect(tour).toHaveCount(0);
    await expect(page).toHaveURL("/");
    await page.reload();
    await expect(page.getByRole("button", { name: "Take Interactive Tour" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Dismiss tour invitation" })).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}
test("dismiss invitation and return to original workspace from Help", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Dismiss tour invitation" }).click();
  await page.goto("/workspace/papertrade/tests?id=summary");
  await page.getByRole("heading", { name: "Suggested order" }).waitFor();
  await page.keyboard.press("?");
  await page.getByRole("button", { name: "Start Product Tour" }).click();
  await expect(page.locator("dialog.tour")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator(".tour-ring")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog.tour")).toHaveCount(0);
  await expect(page).toHaveURL(/tests\?id=summary$/);
});

test("Help leaves an unsaved ZIP scan intact and a missing target recoverable", async ({
  page,
}) => {
  await page.goto("/workspace/import");
  await page.getByText("Upload ZIP", { exact: true }).click();
  await page.getByLabel("Select archive").setInputFiles({
    name: "lab.zip",
    mimeType: "application/zip",
    buffer: await archive(fixture),
  });
  await page.getByRole("button", { name: "Import ZIP" }).click();
  const scan = page.getByText(/Scan complete/);
  await expect(scan).toBeVisible({ timeout: 20000 });
  await page.keyboard.press("?");
  await page.getByRole("button", { name: "Start Product Tour" }).click();
  const tour = page.locator("dialog.tour");
  await tour.getByRole("button", { name: "Next" }).click();
  await expect(tour.locator(".tour-ring")).toBeVisible();
  await page
    .frameLocator("dialog iframe")
    .locator('[data-tour="overview"]')
    .evaluate((e) => e.removeAttribute("data-tour"));
  await expect(tour.getByRole("button", { name: "Return to step" })).toBeVisible({
    timeout: 15000,
  });
  await tour.getByRole("button", { name: "Return to step" }).click();
  await expect(tour.locator(".tour-ring")).toBeVisible();
  await tour.getByRole("button", { name: "Skip" }).click();
  await expect(scan).toBeVisible();
  await expect(page.getByText("Save local repository")).toBeVisible();
  await expect(page).toHaveURL(/workspace\/import$/);
});
