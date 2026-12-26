import { test, expect } from "@playwright/test";
import { demoHref } from "../../src/features/workspace/routes";
import { archive } from "../archive";
test("reviewed consent, scoped cache and citation navigation with mocked Gemini", async ({
  page,
}) => {
  const identity = {
    state: "authenticated",
    user: {
      id: "person",
      login: "demo",
      name: "Test Person",
      email: null,
      image: null,
      createdAt: new Date().toISOString(),
    },
    fresh: true,
    expires: new Date(Date.now() + 600000).toISOString(),
  };
  let calls = 0;
  await page.route("**/api/session", (route) => route.fulfill({ json: identity }));
  await page.route("**/api/usage", (route) =>
    route.fulfill({
      json: {
        enabled: true,
        version: "grounded-1",
        model: "gemini-3.5-flash-lite",
        remainingDay: 3,
        remainingMinute: 1,
      },
    }),
  );
  await page.route("**/api/ai", (route) => {
    calls++;
    expect(route.request().postDataJSON()).toMatchObject({
      approved: true,
      snapshotId: "papertrade-a-v1",
    });
    return route.fulfill({
      json: { text: "Example answer", references: ["S-ui"], insufficient: false },
    });
  });
  await page.goto(demoHref("assistant"));
  await page.getByText("Review Gemini sample questions").click();
  await page.getByText("Check eligibility and usage").click({ timeout: 12000 });
  const send = page.getByText("Send to Gemini");
  await expect(send).toBeDisabled();
  for (let i = 0; i < 2; i++) {
    await page.getByLabel(/I approve sending/).check();
    await send.click();
    await expect(page.getByText("Example answer", { exact: true })).toHaveCount(i + 1);
  }
  expect(calls).toBe(1);
  await page.getByRole("article").first().getByRole("link").click();
  await expect(page.locator(".monaco-host")).toHaveAttribute("data-line", "2", {
    timeout: 20000,
  });
  await page.goto(demoHref("documentation"));
  await page.getByRole("button", { name: "Enhance sample section with Gemini" }).click();
  expect(calls).toBe(1);
  await page.getByText("Check eligibility and usage").click();
  await page.getByLabel(/I approve sending/).check();
  await page.getByText("Send to Gemini").click();
  await page.getByRole("button", { name: "Add cited explanation" }).click();
  await expect(page.locator(".paper")).toContainText("Example answer");
  await expect(page.locator(".paper")).toContainText(":2");
  expect(calls).toBe(2);
  await page.goto(demoHref("documentation") + "?v=B");
  await expect(page.locator(".paper")).toBeVisible();
  await expect(page.getByText("Enhance sample section with Gemini")).toHaveCount(0);
});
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
  await click("Repository assistant");
  await page.getByLabel("Repository question").fill("Impact of zipOnly");
  await click("Search locally");
  await page.getByRole("button", { name: /L1 · x.ts:2/ }).click({ timeout: 12000 });
  await expect(page.locator(".monaco-host")).toHaveAttribute("data-line", "2", {
    timeout: 20000,
  });
  expect(leaks).toBe(0);
});
