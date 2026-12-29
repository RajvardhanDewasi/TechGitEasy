import { test, expect } from "@playwright/test";
import { archive } from "../archive";
test("import assistant never submits private questions", async ({ page }) => {
  let leaks = 0;
  page.on("request", (req) => {
    if (req.url().includes("/api/ai") || (req.url() + req.postData()).includes("zipOnly"))
      leaks++;
  });
  await page.goto("/workspace/import");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click({ timeout: 20000 });
  await click("Upload ZIP");
  await page.getByLabel("Select archive").setInputFiles({
    name: "sample.zip",
    mimeType: "application/zip",
    buffer: await archive({
      "x.ts": "// library\nexport function zipOnly(){return 4}",
      "y.ts": "import {zipOnly} from './x'\nexport function main(){return zipOnly()}",
    }),
  });
  await click("Import ZIP");
  await click("Explore in memory");
  await page
    .getByRole("group", { name: "Repository tools" })
    .getByText("Repository assistant")
    .click();
  await expect(page.getByText(/Gemini is unavailable/)).toBeVisible();
  await expect(page.getByRole("button", { name: /Explain zipOnly/ })).toBeVisible();
  await page.getByLabel("Repository question").fill("Impact of zipOnly");
  await click("Search locally");
  await page.getByRole("button", { name: /L1 · x.ts:2/ }).click({ timeout: 12000 });
  await expect(page.locator(".monaco-host")).toHaveAttribute("data-line", "2", {
    timeout: 20000,
  });
  expect(leaks).toBe(0);
});
