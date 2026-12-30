import { expect, test, type Page } from "@playwright/test";
import { archive, fixture } from "../archive";

// Hold the real worker bootstrap request while advancing only the page clock.
// The old execution timers would abort each job before the script arrived.
async function delayedStart(
  page: Page,
  action: () => Promise<void>,
  check: () => Promise<void>,
) {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  let waiting = false;
  await page.route(
    /worker[^/]*\.js(?:[?#].*)?$/i,
    async (route) => {
      waiting = true;
      await gate;
      await route.continue();
    },
    { times: 1 },
  );
  try {
    await action();
    await expect.poll(() => waiting, { timeout: 30000 }).toBe(true);
    await page.clock.fastForward(95000);
    await check();
  } finally {
    release();
  }
}
const inputs = process.env.LIVE_GITHUB === "1" ? ["ZIP", "GitHub"] : ["ZIP"];
for (const input of inputs) {
  test(
    "slow worker downloads preserve " + input + " import, compiler and map execution budgets",
    async ({ page }) => {
      test.setTimeout(180000);
      await page.clock.install();
      await page.goto("/workspace/import");
      const main = page.locator("main");
      const button = (name: string) => main.getByRole("button", { name, exact: true });
      if (input === "GitHub") {
        await page.getByLabel("Repository URL").fill("sindresorhus/p-limit");
        await button("Preview repository").click();
        await expect(button("Import public repository")).toBeVisible({ timeout: 30000 });
      } else {
        await button("Upload ZIP").click();
        await page.getByLabel("Select archive").setInputFiles({
          name: "startup.zip",
          mimeType: "application/zip",
          buffer: await archive(fixture),
        });
      }
      await delayedStart(
        page,
        () => button(input === "GitHub" ? "Import public repository" : "Import ZIP").click(),
        async () => {
          await expect(button("Cancel import")).toBeVisible();
          await expect(main.getByText(/Extraction exceeded/)).toHaveCount(0);
        },
      );
      await button("Save local repository").click({ timeout: 90000 });
      await delayedStart(
        page,
        () => button("Open existing repository").click(),
        async () => {
          await expect(button("Cancel analysis")).toBeVisible();
          await expect(main.getByText(/Analysis exceeded/)).toHaveCount(0);
        },
      );
      await expect(main.getByText("Analysis complete · Saved locally")).toBeVisible({
        timeout: 60000,
      });
      await delayedStart(
        page,
        () => button("Architecture").click(),
        async () => {
          await expect(main.getByText(/Arranging graph/)).toBeVisible();
          await expect(button("Retry layout")).toHaveCount(0);
          await button("Detailed").click();
          await button("Files").click();
          await button("Directories").click();
        },
      );
      await expect(main.locator(".import-map .graph-card").first()).toBeVisible({
        timeout: 40000,
      });
      await expect(button("Directories")).toHaveAttribute("aria-pressed", "true");
      await expect(main.locator(".import-map .graph-card").first()).toContainText("Directory");
    },
  );
}
