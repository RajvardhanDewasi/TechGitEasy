import { appConfig } from "../../src/config/app";
import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { ZipReader, Uint8ArrayReader, TextWriter } from "@zip.js/zip.js";
import { archive } from "../archive";
test.skip(!appConfig.features.documentation, "Temporarily disabled in production");
test("local documentation workspace exports, print and restored history", async ({
  page,
}, info) => {
  test.setTimeout(100000);
  const leaks: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/ai") || (r.url() + r.postData()).includes("privateWidget"))
      leaks.push("sent");
  });
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click({ timeout: 25000 });
  await page.goto("/workspace/import");
  page.setDefaultTimeout(15000);
  await expect(page.getByLabel("Repository URL")).toBeEnabled({ timeout: 20000 });
  await click("Upload ZIP");
  await page.getByLabel("Select archive").setInputFiles({
    name: "work.zip",
    mimeType: "application/zip",
    buffer: await archive({
      "package.json": JSON.stringify({
        name: "atlas",
        packageManager: "npm@11.0.0",
        scripts: { build: "never-expose-this-body" },
        dependencies: { react: "19.0.0" },
      }),
      "src/lib.ts": "export function privateWidget(a:number){return a+1}",
      "src/app.ts":
        "import {privateWidget} from './lib';export function call(){return privateWidget(1)}",
      "spec.test.ts": "import {call} from './src/app';test('calc',()=>call())",
    }),
  });
  await click("Import ZIP");
  await click("Save local repository");
  await click("Open existing repository");
  await expect(page.getByText("Analysis complete · Saved locally")).toBeVisible({
    timeout: 30000,
  });
  await click("Documentation & reports");
  await page.getByLabel("Find documentation target").fill("privateWidget");
  await page.getByLabel("Documentation impact target").selectOption({ index: 1 });
  await click("Generate locally");
  const editor = page.getByLabel("Markdown source", { exact: true });
  await expect(editor).toHaveValue(/npm run build/, { timeout: 15000 });
  const preview = page.frameLocator('iframe[title="Document preview"]');
  await expect(preview.getByRole("navigation")).toContainText("Installation");
  await page.getByLabel("Diagram type").selectOption({ label: "Function calls" });
  await expect(
    page.frameLocator('iframe[title="Diagram preview"]').locator("svg"),
  ).toContainText("privateWidget");
  await page
    .getByLabel("Document type")
    .selectOption({ label: "Consolidated technical report" });
  await expect(editor).toHaveValue(/Direct callback|Indirect callback/);
  await editor.fill(
    (await editor.inputValue()) +
      "\n\n## Notes\n\nHand edited\n<img src=x onerror=alert(1)>\npassword = neverSaveThis",
  );
  await expect(preview.getByText("Hand edited")).toBeVisible();
  await expect(preview.locator("img")).toHaveCount(0);
  page.once("dialog", (dialog) => dialog.dismiss());
  await click("Regenerate");
  await expect(editor).toHaveValue(/Hand edited/);
  await click("Save on device");
  await expect(page.getByText("Saved on this device.", { exact: true })).toBeVisible();
  const get = async (name: string) => {
    const event = page.waitForEvent("download", { timeout: 15000 });
    await click(name);
    return readFile(await (await event).path());
  };
  const md = (await get("Markdown")).toString();
  expect(md).toContain("Hand edited");
  expect(md).not.toMatch(/neverSaveThis|never-expose-this-body|<img/);
  const json = JSON.parse((await get("JSON")).toString());
  expect(json.markdown).toEqual(md);
  expect(json.scope).toContain("Snapshot");
  const svg = (await get("Download SVG")).toString();
  expect(svg).toContain("<svg");
  expect(svg).toContain("CALLS");
  const zip = new ZipReader(new Uint8ArrayReader(await get("ZIP")), { useWebWorkers: false });
  const entries = await zip.getEntries();
  expect(entries).toHaveLength(15);
  for (const entry of entries) {
    if (entry.directory) continue;
    const text = await entry.getData(new TextWriter());
    expect(text).not.toMatch(/neverSaveThis|never-expose-this-body|<img/);
    if (entry.filename === "documentation.md") expect(text).toEqual(md);
    if (entry.filename.endsWith(".mmd")) expect(text).toContain("flowchart LR");
  }
  await zip.close();
  const html = (await get("HTML")).toString();
  expect(html).toContain("@page");
  const print = await page.context().newPage();
  await print.setContent(html);
  await print.emulateMedia({ media: "print" });
  expect(await print.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true);
  const pdf = await print.pdf({
    path: info.outputPath("document.pdf"),
    preferCSSPageSize: true,
  });
  expect(pdf.toString("ascii", 0, 4)).toBe("%PDF");
  await print.screenshot({ path: info.outputPath("print.png") });
  await print.close();
  await click("Close documents");
  await click("Documentation & reports");
  await click("Generate locally");
  await page.getByText(/History · 1 on this device/).click();
  await page.getByRole("button", { name: /Consolidated technical report ·/ }).click();
  await expect(editor).toHaveValue(/Hand edited/);
  await page.getByText(/Sections and order/).click();
  await click("Move Project overview down");
  await expect(editor).toHaveValue(/## Installation and setup[\s\S]*## Project overview/);
  await page.getByText("Source evidence · generated sections").click();
  await page.getByRole("button", { name: "src/lib.ts:1", exact: true }).first().click();
  await expect(page.locator(".monaco-host")).toHaveAttribute("data-line", "1", {
    timeout: 20000,
  });
  expect(leaks).toEqual([]);
});
