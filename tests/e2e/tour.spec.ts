import { test, expect } from "@playwright/test";
import { archive, fixture } from "../archive";
test("workspace Help describes real workflows and keeps unsaved ZIP data", async ({ page }) => {
  await page.goto("/workspace/import?source=zip");
  await page.getByLabel("Select archive").setInputFiles({
    name: "lab.zip",
    mimeType: "application/zip",
    buffer: await archive(fixture),
  });
  await page.getByRole("button", { name: "Import ZIP" }).click();
  await expect(page.getByText(/Scan complete/)).toBeVisible({ timeout: 20000 });
  await page.keyboard.press("?");
  const help = page.getByRole("dialog");
  await expect(help).toContainText("GitHub repository");
  await expect(help).not.toContainText(/PaperTrade|Start Product Tour|Demo limitations/);
  await page.keyboard.press("Escape");
  await expect(page.getByText("Save local repository")).toBeVisible();
});
