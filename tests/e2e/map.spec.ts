import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { archive } from "../archive";
test("imported architecture, layout, source navigation, local deep links and exports", async ({
  page,
  context,
}, info) => {
  test.setTimeout(110000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.name + " " + e.message.slice(0, 80)));
  page.on("request", (r) => {
    if ((r.url() + r.postData()).includes("privateMapLeaf")) errors.push("source leak");
  });
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/workspace/import");
  const main = page.locator("main"),
    map = main.locator(".import-map"),
    canvas = map.getByTestId("import-canvas");
  const button = (name: string) => main.getByRole("button", { name, exact: true });
  await button("Upload ZIP").click();
  await page.getByLabel("Select archive").setInputFiles({
    name: "flow.zip",
    mimeType: "application/zip",
    buffer: await archive({
      "api/entry.ts":
        "import {middle} from '../core/middle'\nexport function entry(){ middle() }",
      "core/middle.ts":
        "import {privateMapLeaf} from './leaf'\nexport function middle(){privateMapLeaf()}",
      "core/leaf.ts":
        "import {middle} from './middle'\n\nexport function privateMapLeaf(){middle()}",
      "tests/entry.test.ts":
        "import {entry} from '../api/entry'\nfunction check(){entry()}\ntest('entry',check)",
      "app/api/items/route.ts":
        "import {entry} from '../../../api/entry'\nexport function GET(){return entry()}",
    }),
  });
  await button("Import ZIP").click();
  await button("Save local repository").click({ timeout: 30000 });
  await button("Open existing repository").click();
  await button("Architecture").click({ timeout: 30000 });
  await expect(canvas.locator(".graph-card").first()).toBeVisible({ timeout: 30000 });
  await expect(canvas.locator(".react-flow__minimap-node").first()).toBeVisible();
  await map.scrollIntoViewIfNeeded();
  await map.screenshot({ path: info.outputPath("map.png") });
  await button("Detailed").click();
  await button("Files + APIs").click();
  await button("Filters").click();
  await map.getByLabel("Edge labels").selectOption("Off");
  await expect(canvas.locator(".arc-label text")).toHaveCount(0);
  await map.getByLabel("Edge labels").selectOption("On");
  await expect(canvas.locator(".arc-label text").first()).toBeVisible();
  await button("Hide filters").click();
  await canvas.getByText("leaf.ts", { exact: true }).dblclick();
  await expect(map.locator("aside strong")).toContainText("leaf.ts");
  await button("Clear selection").click();
  await canvas.locator(".react-flow__controls-fitview").click();
  const box = canvas.locator(".react-flow__node").filter({ hasText: "middle.ts" }).first();
  const before = await box.getAttribute("style");
  const point = await box.boundingBox();
  if (!point) throw Error("Node missing");
  await page.mouse.move(point.x + 50, point.y + 22);
  await page.mouse.down();
  await page.mouse.move(point.x + 88, point.y + 22, { steps: 8 });
  await page.mouse.up();
  await expect.poll(() => box.getAttribute("style")).not.toBe(before);
  const viewport = canvas.locator(".react-flow__viewport"),
    original = await viewport.getAttribute("style");
  await canvas.locator(".react-flow__controls-zoomin").click();
  await expect.poll(() => viewport.getAttribute("style")).not.toBe(original);
  await canvas.locator(".react-flow__controls-fitview").click();
  await button("Filters").click();
  await map.getByLabel("Map relationship").selectOption("IMPORTS");
  await expect(canvas.locator(".react-flow__edge")).toHaveCount(5);
  await map.getByRole("button", { name: /Hide isolated/ }).click();
  await expect(canvas.locator(".graph-card")).toHaveCount(5);
  await map.getByRole("button", { name: /Show isolated/ }).click();
  await expect(canvas.locator(".graph-card")).toHaveCount(6);
  await map.getByLabel("Map node type").selectOption("File");
  await expect(canvas.locator(".graph-card")).toHaveCount(4);
  await button("Hide filters").click();
  await button("API").click();
  await expect(canvas.getByText("GET /api/items")).toBeVisible();
  await button("Tests").click();
  await expect(canvas.getByText("entry.test.ts", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Use light theme" }).first().click();
  await map.getByLabel("Map layout").selectOption("Horizontal");
  await expect(map.getByText(/Arranging graph/)).toHaveCount(0);
  await button("Directories").click();
  await canvas
    .locator(".graph-card b")
    .filter({ hasText: /^core$/ })
    .click();
  await map.getByText(/Expand directory/).click();
  await canvas.getByText("middle.ts", { exact: true }).click();
  await expect(map.locator("aside strong")).toContainText("middle.ts");
  await button("Expand module").click();
  await expect(canvas.getByText("middle", { exact: true })).toBeVisible();
  await button("Functions").click();
  await canvas.getByText("entry", { exact: true }).click();
  await map.getByLabel("Shortest path to").selectOption({ label: "privateMapLeaf" });
  await expect(map.getByText("Directed path · 2 hops")).toBeVisible();
  await button("Focus mode").click();
  await map.getByLabel("Map layout").selectOption("Vertical");
  await expect(map.getByText("Directed path · 2 hops")).toBeVisible();
  await expect(map.getByText(/Arranging graph/)).toHaveCount(0);
  await button("Fullscreen").click();
  await expect(button("Exit fullscreen")).toBeVisible();
  await page.keyboard.press("Escape");
  await map.locator(".arc-menu summary").click();
  for (const ext of ["JSON", "SVG", "PNG"]) {
    const event = page.waitForEvent("download", { timeout: 8000 });
    await button(ext).click();
    const d = await event,
      bytes = await readFile(await d.path());
    expect(d.suggestedFilename()).toBe("architecture." + ext.toLowerCase());
    if (ext === "JSON")
      expect(
        JSON.parse(bytes.toString()).edges.filter((e: { path: boolean }) => e.path),
      ).toHaveLength(2);
    if (ext === "SVG") expect(bytes.toString()).toContain("privateMapLeaf");
    if (ext === "PNG") expect(bytes.subarray(1, 4).toString()).toBe("PNG");
  }
  await button("List view").click();
  await map.getByRole("button", { name: /^privateMapLeaf · Function/ }).click();
  await button("View source").click();
  await expect(main.locator(".monaco-host")).toHaveAttribute("data-line", "3", {
    timeout: 30000,
  });
  await button("Architecture").click();
  await button("Copy local link").click();
  await expect(map.getByText(/Local link copied/)).toBeVisible();
  const url = await page.evaluate(() => navigator.clipboard.readText());
  expect(url).toMatch(/\/workspace\/repositories#map=[a-f0-9-]{36}\.n\d+$/);
  await page.goto("/workspace/repositories");
  await main.getByRole("button", { name: /Open repository ·/ }).click();
  await button("Architecture").click();
  await expect(map.getByLabel("Map layout")).toHaveValue("Vertical");
  await expect(map.locator("aside strong")).toHaveText("privateMapLeaf");
  await page.goto(url);
  // The hash resolves asynchronously. The previous Functions view has the same selection.
  await expect(map.getByLabel("Graph view")).toHaveValue("All");
  await expect(map.locator("aside strong")).toHaveText("privateMapLeaf");
  await button("Filters").click();
  await button("Cycles").click();
  await expect(canvas.locator(".graph-card")).toHaveCount(4);
  await button("Reset map").click();
  await button("Hide filters").click();
  await map.getByLabel("Search map").fill("privateMapLeaf");
  await map
    .getByRole("button", { name: /privateMapLeaf · Function/ })
    .first()
    .click();
  await expect(map.locator("aside strong")).toHaveText("privateMapLeaf");
  await page.setViewportSize({ width: 390, height: 820 });
  await expect(map.getByLabel("Graph view")).toBeVisible();
  await expect(map.getByLabel("Map relationship")).toBeHidden();
  await button("Filters").click();
  await expect(map.getByLabel("Map relationship")).toBeVisible();
  await button("Hide filters").click();
  await canvas.scrollIntoViewIfNeeded();
  await canvas.screenshot({ path: info.outputPath("phone.png") });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    390,
  );
  await button("Show dependencies").click();
  await expect(main.getByRole("heading", { name: "privateMapLeaf" })).toBeVisible();
  expect(errors).toEqual([]);
});
