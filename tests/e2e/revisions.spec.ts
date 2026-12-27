import { test, expect } from "@playwright/test";
import { archive } from "../archive";
import { readFile } from "node:fs/promises";
test("guest public fork review uses immutable merge base and never posts", async ({ page }) => {
  const sha = (i: number) => String(i).repeat(40),
    repo = { full_name: "org/repo", private: false };
  const reads: string[] = [];
  await page.route("https://api.github.com/**", (route) => {
    const url = new URL(route.request().url());
    expect(route.request().method()).toBe("GET");
    const path = url.pathname,
      id = path.split("/").at(-1);
    const json = path.endsWith("/files")
      ? [{ filename: "index.ts", status: "modified", additions: 1, deletions: 1 }]
      : path.includes("/pulls/")
        ? {
            title: "Price change",
            state: "open",
            changed_files: 1,
            base: { sha: sha(1), repo },
            head: { sha: sha(2), repo: { ...repo, full_name: "fork/repo" } },
          }
        : path.includes("/compare/")
          ? { merge_base_commit: { sha: sha(3) } }
          : path.includes("/git/commits/")
            ? { sha: id, tree: { sha: id } }
            : path.includes("/git/trees/")
              ? {
                  truncated: false,
                  tree: [{ path: "index.ts", type: "blob", mode: "100644", size: 40, sha: id }],
                }
              : { private: false };
    return route.fulfill({ json, headers: { "access-control-allow-origin": "*" } });
  });
  await page.route("https://raw.githubusercontent.com/**", (route) => {
    reads.push(route.request().url());
    return route.fulfill({
      body:
        "export function price(){return " +
        (route.request().url().includes(sha(2)) ? 2 : 1) +
        "}",
      headers: { "access-control-allow-origin": "*" },
    });
  });
  await page.goto("/workspace/import");
  await page.getByRole("button", { name: "Pull request", exact: true }).click();
  await page.getByLabel("Pull request URL").fill("https://github.com/org/repo/pull/7");
  await page.getByRole("button", { name: "Analyze pull request" }).click();
  await expect(page.getByText("PR #7 · Price change")).toBeVisible({ timeout: 20000 });
  expect(reads.map((x) => new URL(x).pathname)).toEqual([
    "/org/repo/" + sha(3) + "/index.ts",
    "/fork/repo/" + sha(2) + "/index.ts",
  ]);
  const event = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export PR report" }).click();
  const report = await readFile(await (await event).path(), "utf8");
  expect(report).toContain("price");
  expect(report).toContain(sha(3));
  await expect(page.getByText("Changes · 1 files")).toBeVisible();
});
test("two snapshots, local tools, static playback and comparison", async ({ page }) => {
  test.setTimeout(100000);
  const main = page.locator("main");
  const click = (name: string) =>
    main.getByRole("button", { name, exact: true }).click({ timeout: 15000 });
  for (const v of [1, 2]) {
    await page.goto("/workspace/import");
    await click("Upload ZIP");
    await page.getByLabel("Select archive").setInputFiles({
      name: "evolution.zip",
      mimeType: "application/zip",
      buffer: await archive({
        "index.ts": "import {run} from './lib';export function start(){return run()}",
        "lib.ts": "export function run(){return " + v + "}",
        "other.ts": "export function other(){return 0}",
      }),
    });
    await click("Import ZIP");
    await main.getByRole("button", { name: /Save local repository|Save new snapshot/ }).click();
    await click("Open existing repository");
    await expect(main.getByText("Analysis complete · Saved locally")).toBeVisible({
      timeout: 30000,
    });
  }
  await expect(main.getByText(/1 unchanged \/ 2 invalidated/)).toBeVisible();
  await click("Architecture rules");
  await click("Check architecture");
  await expect(main.getByText(/0 violations/)).toBeVisible();
  await click("Close tool");
  await click("Onboarding roadmap");
  await main.getByLabel("Reviewed index.ts").check();
  await click("Save reading progress");
  await expect(main.getByText(/Saved on device/)).toBeVisible();
  await click("Close tool");
  await click("Execution flow");
  await main.getByLabel("Flow entry").selectOption({ index: 0 });
  await click("Play flow");
  await expect(main.locator("dialog pre")).toContainText("CALLS");
  await click("Close tool");
  await click("Time Machine");
  await click("Play timeline");
  await expect(main.getByText(/Nodes modified · 2/)).toBeVisible({ timeout: 15000 });
  await expect(main.getByRole("meter", { name: "Complexity left", exact: true })).toBeVisible();
  await click("Close tool");
  await click("Compare repositories");
  await click("Compare architecture");
  await expect(main.getByText("Complexity / function", { exact: false }).first()).toBeVisible({
    timeout: 15000,
  });
  const event = page.waitForEvent("download");
  await click("JSON");
  const result = JSON.parse(await readFile(await (await event).path(), "utf8"));
  expect(result.left.snapshot).not.toEqual(result.right.snapshot);
  expect(result.sharedNodes).toBeGreaterThan(2);
});

test("worker startup failure leaves the importer usable", async ({ page }) => {
  await page.goto("/workspace/import");
  await page.getByRole("button", { name: "Pull request", exact: true }).click();
  await page.getByLabel("Pull request URL").fill("https://github.com/org/repo/pull/7");
  await page.evaluate(() => {
    window.Worker = new Proxy(window.Worker, {
      construct() {
        throw new DOMException("Worker blocked");
      },
    });
  });
  const start = page.getByRole("button", { name: "Analyze pull request" });
  await start.click();
  await expect(page.getByText(/Cannot start analysis/)).toBeVisible();
  await expect(start).toBeEnabled();
  await page.getByRole("button", { name: "Upload ZIP" }).click();
  await expect(page.getByLabel("Select archive")).toBeAttached();
});
