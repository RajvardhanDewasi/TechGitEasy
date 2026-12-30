import { test, expect } from "@playwright/test";
import { archive } from "../archive";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

for (const name of ["TechGitEasy", "SnapShare"]) {
  test("system projection for " + name, async ({ page }) => {
    test.skip(process.env.ARC_LOCAL !== "1", "Optional local checkout verification");
    test.setTimeout(160000);
    const files: Record<string, string> = {};
    const root = name === "TechGitEasy" ? "." : "../SnapShare";
    async function collect(dir: string) {
      for (const entry of await readdir(join(root, dir), { withFileTypes: true })) {
        const path = dir + "/" + entry.name;
        if (entry.isDirectory() && !entry.name.startsWith(".") && entry.name !== "node_modules")
          await collect(path);
        if (
          entry.isFile() &&
          /\.[jt]sx?$/.test(path) &&
          !/secret|credential|private[-_]?key/i.test(path)
        )
          files[path] = await readFile(join(root, path), "utf8");
      }
    }
    for (const dir of name === "TechGitEasy"
      ? ["src"]
      : ["backend/src", "backend/tests", "frontend/src"])
      await collect(dir);
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto("/workspace/import?source=zip");
    await page.getByLabel("Select archive").setInputFiles({
      name: name + ".zip",
      mimeType: "application/zip",
      buffer: await archive(files),
    });
    const btn = (name: string) =>
      page.locator("main").getByRole("button", { name, exact: true });
    await btn("Import ZIP").click();
    await btn("Explore in memory").click({ timeout: 30000 });
    console.log(name, await page.getByTestId("graph-stats").innerText({ timeout: 90000 }));
    await btn("Architecture").click({ timeout: 90000 });
    const map = page.locator(".import-map");
    const start = Date.now();
    await expect(map.locator(".graph-card").first()).toBeVisible({ timeout: 20000 });
    console.log(name, Object.keys(files).length, "files, map ready ms", Date.now() - start);
    await expect(map.locator(".arc-percent")).toBeVisible();
    console.log(
      await map.locator(".arc-foot").innerText(),
      await map.locator(".arc-percent").innerText(),
    );
    for (const width of [1366, 1440, 1920, 820, 390]) {
      await page.setViewportSize({
        width,
        height: width === 1366 ? 768 : width > 1500 ? 1080 : 900,
      });
      await map.scrollIntoViewIfNeeded();
      await expect(map.locator(".arc-foot")).not.toContainText("Arranging graph");
      const cards = await map.locator(".graph-card").evaluateAll((nodes) =>
        nodes.map((n) => {
          const r = n.getBoundingClientRect();
          return {
            left: r.left,
            top: r.top,
            right: r.right,
            bottom: r.bottom,
            font:
              (parseFloat(getComputedStyle(n.querySelector("b")!).fontSize) * r.width) / 236,
          };
        }),
      );
      expect(cards.every((a) => a.font >= 12)).toBe(true);
      expect(
        cards.some((a, i) =>
          cards
            .slice(i + 1)
            .some(
              (b) =>
                a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom,
            ),
        ),
      ).toBe(false);
      if (width === 1366) {
        const bounds = await map.locator(".flow-wrap").boundingBox();
        expect(
          cards.every(
            (c) =>
              c.left >= bounds!.x &&
              c.right <= bounds!.x + bounds!.width &&
              c.top >= bounds!.y &&
              c.bottom <= bounds!.y + bounds!.height,
          ),
        ).toBe(true);
        console.log(name, "minimum title px", Math.min(...cards.map((c) => c.font)));
      }
      await map.screenshot({
        path: "playwright-report/" + name + width + ".png",
        animations: "disabled",
      });
      expect(await map.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(
        1,
      );
    }
    await page.setViewportSize({ width: 1440, height: 930 });
    await page.getByRole("button", { name: "Use light theme" }).first().click();
    await btn("Module").click();
    await expect(map.getByText("Arranging graph…")).toHaveCount(0);
    await expect(map.locator(".graph-card").first()).toBeVisible();
    console.log(name, "Module", await map.locator(".arc-foot").innerText());
    await map.screenshot({ path: "playwright-report/" + name + "Module.png" });
  });
}
test("group evidence, drill-down, heat, presentation and named views", async ({ page }) => {
  const files: Record<string, string> = {
    "project/services/accounts.ts": "export function account(){return 1}",
    "project/controllers/session.ts":
      "import {account} from '../services/accounts';export function session(){return account()}",
    "project/components/Button.tsx": "export const Button=()=> <button/>",
  };
  for (let i = 0; i < 35; i++)
    files["project/app/api/events/" + i + "/route.ts"] =
      "import {session} from '../../../../controllers/session'; export function GET(){return session()}";
  await page.goto("/workspace/import?source=zip");
  await page.getByLabel("Select archive").setInputFiles({
    name: "application.zip",
    mimeType: "application/zip",
    buffer: await archive(files),
  });
  const btn = (name: string) => page.locator("main").getByRole("button", { name, exact: true });
  await btn("Import ZIP").click();
  await btn("Save local repository").click();
  await btn("Open existing repository").click();
  await btn("Architecture").click();
  const map = page.locator(".import-map"),
    canvas = map.getByTestId("import-canvas");
  await expect(canvas.locator(".graph-card")).toHaveCount(3, { timeout: 20000 });
  const api = canvas.getByText("API Layer", { exact: true });
  const coords = () =>
    canvas
      .locator(".react-flow__node")
      .evaluateAll((els) => els.map((e) => (e as HTMLElement).style.transform));
  const start = await coords();
  await canvas.locator(".arc-label").first().click();
  await expect(map.locator("aside")).toContainText("Link evidence");
  await btn("Close inspector").click();
  await api.click();
  await expect(map.locator("aside")).toContainText("35 files");
  await expect(map.locator("aside")).toContainText("Next App");
  expect(await coords()).toEqual(start);
  await btn("Drill into group").click();
  await expect(canvas.locator(".graph-card")).toHaveCount(1);
  await expect(canvas.locator(".graph-card")).toContainText("Events API");
  await btn("← Back").click();
  await expect(map.locator("aside strong")).toHaveText("API Layer");
  await expect(canvas.locator(".graph-card")).toHaveCount(3);
  await btn("Close inspector").click();
  await api.dblclick();
  await expect(btn("Module")).toHaveAttribute("aria-pressed", "true");
  await expect(canvas.locator(".graph-card")).toHaveCount(1);
  await expect(canvas.locator(".graph-card")).toContainText("35 routes");
  await canvas.getByText("Events API", { exact: true }).dblclick();
  await expect(map.locator("aside")).toContainText("Endpoints · 35");
  await expect(canvas.locator(".graph-card")).toHaveCount(1);
  await btn("Return to System").click();
  await btn("Filters").click();
  await btn("Heatmap").click();
  await expect(map.locator(".arc-degree").first()).toBeVisible();
  await map.getByLabel("View name").fill("Overview one");
  await btn("Save view").click();
  await expect(btn("Overview one")).toBeVisible();
  await expect(map.getByText(/View saved locally/)).toBeVisible();
  await btn("Hide filters").click();
  await btn("Presentation").click();
  await btn("Next").click();
  await btn("Exit presentation").click();
  await page.goto("/workspace/repositories");
  await page.reload();
  await page.getByRole("button", { name: /Open repository ·/ }).click();
  await btn("Architecture").click();
  await btn("Filters").click();
  await btn("Overview one").click();
  await expect(map.locator(".arc-degree").first()).toBeVisible();
  await expect(canvas.locator(".graph-card")).toHaveCount(3);
});
