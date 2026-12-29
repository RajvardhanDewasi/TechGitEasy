import { test, expect, type Page } from "@playwright/test";
import { archive, fixture } from "../archive";
async function save(page: Page, name: string) {
  await page.goto("/workspace/import?source=zip");
  await expect(page.getByRole("button", { name: "Upload ZIP", exact: true })).toBeEnabled();
  await page
    .locator("main")
    .getByLabel("Select archive")
    .setInputFiles({
      name: name + ".zip",
      mimeType: "application/zip",
      buffer: await archive(fixture),
    });
  await page.getByRole("button", { name: "Import ZIP" }).click();
  await page.getByText("Save local repository").click({ timeout: 15000 });
  await page.getByText("Open existing repository").click();
  await expect(page.getByText("Analysis complete · Saved locally")).toBeVisible({
    timeout: 25000,
  });
  return page.getByTestId("snapshot").innerText();
}
test("fresh guests get actionable imports and obsolete preferences never launch a tour", async ({
  page,
}) => {
  await page.addInitScript(() => {
    sessionStorage.setItem("tge:tour:step", "3");
    localStorage.setItem("tge:tour:v1", "completed");
  });
  await page.goto("/");
  await expect(page.locator("body")).not.toContainText(
    /PaperTrade|Explore Demo|Interactive Tour/,
  );
  await page.getByRole("link", { name: "Analyze Repository" }).first().click();
  await expect(page.getByLabel("Repository URL")).toBeVisible();
  await expect(page.getByRole("button", { name: "Pull request" })).toBeVisible();
  await page.goto("/workspace");
  await expect(page.getByText("Your workspace is ready.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Import GitHub Repository" })).toHaveAttribute(
    "href",
    "/workspace/import",
  );
  await page.getByRole("link", { name: "Upload ZIP" }).click();
  await expect(page.getByLabel("Select archive")).toBeAttached();
  await page.goto("/workspace/papertrade/code?id=value");
  await expect(page).toHaveURL("/workspace/repositories");
  await expect(page.locator(".repo-card")).toHaveCount(0);
  await expect(page.locator("body")).not.toContainText(
    /PaperTrade|Explore Demo|Interactive Tour/,
  );
});
test("a real import named PaperTrade survives the legacy redirect and restores the saved snapshot", async ({
  page,
}) => {
  const snapshot = await save(page, "PaperTrade");
  await page.goto("/workspace/papertrade/overview");
  await expect(page).toHaveURL("/workspace/repositories");
  await expect(page.locator(".repo-card")).toHaveCount(1);
  await expect(page.locator(".repo-card")).toContainText("PaperTrade");
  await page.getByLabel("Search repositories").fill("unrelated");
  await expect(page.getByText("No matching repositories")).toBeVisible();
  await page.getByLabel("Search repositories").fill("paper");
  await page.getByRole("button", { name: /Open repository · PaperTrade/ }).click();
  await expect(page.getByTestId("snapshot")).toHaveText(snapshot);
  await page.reload();
  await expect(page.getByTestId("snapshot")).toHaveText(snapshot);
  await page
    .getByRole("group", { name: "Repository tools" })
    .getByText("Code Explorer")
    .click();
  await expect(page.locator(".monaco-host")).toBeVisible({ timeout: 20000 });
  await page.setViewportSize({ width: 390, height: 840 });
  await expect(page.locator("main")).not.toContainText("calculatePortfolioValue");
  await page.goto("/workspace");
  await expect(page.locator(".repo-card")).toContainText("PaperTrade");
});
test("saved repository tool navigation works across themes and widths", async ({ page }) => {
  test.setTimeout(90000);
  await save(page, "Project");
  for (const width of [1366, 390]) {
    await page.setViewportSize({ width, height: 880 });
    if (width === 390) {
      await page.getByRole("button", { name: "Open navigation" }).click();
      await page.getByRole("button", { name: "Use light theme" }).click();
      await page.keyboard.press("Escape");
    }
    const tools = page.getByRole("group", { name: "Repository tools" });
    await expect(tools).not.toContainText(/Code Quality|Documentation|Reports/);
    for (const label of [
      "Architecture",
      "Code Explorer",
      "Dependency Explorer",
      "API Explorer",
      "Repository assistant",
      "Impact Analyzer",
      "Test Intelligence",

      "Overview",
    ]) {
      const action = tools.getByRole("button", { name: label, exact: true });
      await action.click({ timeout: 8000 });
      if (label === "Repository assistant") {
        await expect(page.getByLabel("Repository question")).toBeVisible();
        await page.getByText("Close assistant").click();
      } else await expect(action).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator("main")).not.toContainText(/PaperTrade|Demo · Ready/);
      expect
        .soft(await page.evaluate(() => document.documentElement.scrollWidth), label)
        .toBeLessThanOrEqual(width);
    }
  }
});

test("storage actions only clear the selected local data after confirmation", async ({
  page,
}) => {
  await save(page, "Scratch");
  await page.goto("/workspace/settings#storage");
  const main = page.locator("main");
  await expect(main.getByText(/1 local repository/)).toContainText("1 saved snapshot");
  const clear = async (label: string) => {
    await main.getByRole("button", { name: label }).click();
    await page.getByRole("alertdialog").getByText(label, { exact: true }).click();
  };
  await clear("Clear cached analysis");
  await expect(main.getByText("Clear cached analysis")).toHaveCount(0);
  await expect(main.getByText(/1 local repository/)).toBeVisible();
  await main.getByText("Clear local workspace").click();
  await page.keyboard.press("Escape");
  await expect(main.getByText(/1 local repository/)).toBeVisible();
  await clear("Delete local repository");
  await expect(main.getByText(/0 local repositories/)).toBeVisible();
  await save(page, "Scratch two");
  await page.goto("/workspace/settings#storage");
  await clear("Clear local workspace");
  await expect(main.getByText(/0 local repositories/)).toBeVisible();
});
