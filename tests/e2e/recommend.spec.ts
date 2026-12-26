import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { archive } from "../archive";
test("static test selection and coverage stay local", async ({ page }) => {
  const main = page.locator("main");
  const click = (name: string) =>
    main.getByRole("button", { name, exact: true }).click({ timeout: 20000 });
  const leaks: string[] = [];
  page.on("request", (r) => {
    if ((r.url() + r.postData()).includes("localCalc") || r.url().includes("/api/ai"))
      leaks.push("request");
  });
  await page.goto("/workspace/import");
  await click("Upload ZIP");
  await main.getByLabel("Select archive").setInputFiles({
    name: "tests.zip",
    mimeType: "application/zip",
    buffer: await archive({
      "lib.ts": "export function localCalc(){return 1}",
      "calc.spec.ts": "import {localCalc as calc} from './lib'\ntest('simple',()=>calc())",
      "helper.test.ts": "// candidate",
    }),
  });
  await click("Import ZIP");
  await click("Save local repository");
  await click("Open existing repository");
  await expect(main.getByText("Analysis complete · Saved locally")).toBeVisible({
    timeout: 30000,
  });
  await page.goto("/workspace/repositories");
  await main.getByRole("button", { name: /Open repository ·/ }).click();
  await expect(main.getByText("Restored local analysis")).toBeVisible();
  await click("Test Intelligence");
  await main.getByLabel("Find impact component").fill("localCalc");
  await main.getByRole("button", { name: /localCalc · Function/ }).click();
  await click("Trace impact");
  await expect(main.getByText("High · Direct callback")).toBeVisible({ timeout: 15000 });
  await main.getByText("Local coverage", { exact: false }).first().click();
  await main.getByLabel("Import local coverage").setInputFiles({
    name: "lcov.info",
    mimeType: "text/plain",
    buffer: Buffer.from("SF:lib.ts\nDA:1,1\nend_of_record"),
  });
  await expect(main.getByText(/1 \/ 1 hit records/)).toBeVisible();
  await main.getByLabel("Find recommended tests").fill("simple");
  await expect(main.locator("article").filter({ hasText: "helper.test.ts" })).toHaveCount(0);
  for (const format of ["JSON", "Markdown"]) {
    const download = page.waitForEvent("download");
    await click(format);
    const body = await readFile(await (await download).path(), "utf8");
    expect(body).toContain("calc");
    expect(body).toContain("full suite");
  }
  await main.getByRole("button", { name: /CALLS.*calc.spec.ts:2/ }).click();
  await expect(main.locator(".monaco-host")).toHaveAttribute("data-line", "2", {
    timeout: 20000,
  });
  expect(leaks).toEqual([]);
});
