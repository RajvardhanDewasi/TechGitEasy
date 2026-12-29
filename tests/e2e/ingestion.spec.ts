import { test, expect } from "@playwright/test";
import { archive, fixture } from "../archive";
test("real ZIP to explorer and persisted snapshot cleanup", async ({ page }) => {
  const outbound: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("localNeedle") || r.postData()?.includes("localNeedle"))
      outbound.push("leak");
  });
  await page.goto("/");
  await page.getByText("Open Workspace", { exact: false }).first().click();
  await page.getByRole("link", { name: "Import Repository" }).first().click();
  await page.getByText("Upload ZIP", { exact: true }).click();
  await page.getByLabel("Select archive").setInputFiles({
    name: "lab.zip",
    mimeType: "application/zip",
    buffer: await archive(fixture),
  });
  await page.getByRole("button", { name: "Import ZIP" }).click();
  await expect(page.getByText(/Scan complete/)).toBeVisible({ timeout: 20000 });
  await page.getByText("Save local repository").click();
  await page.getByText("Open existing repository").click();
  const snapshot = await page.getByTestId("snapshot").innerText();
  expect(snapshot).toMatch(/^[a-f0-9]{64}$/);
  await expect(page.getByText(/4 discovered · 2 accepted · 2 skipped/)).toBeVisible();
  await expect(page.getByText(/React 18/)).toBeVisible();
  await expect(page.getByText(/TypeScript ·/)).toBeVisible();
  await expect(page.locator("main")).not.toContainText("PaperTrade");
  const side = page.getByRole("navigation", { name: "Workspace navigation" });
  await side.getByRole("button", { name: "Code Explorer", exact: true }).click();
  await expect(
    side.getByRole("button", { name: "Code Explorer", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await page.getByLabel("Search repository text").fill("localNeedle");
  await page
    .locator(".real-code section")
    .first()
    .getByText(/src\/main.ts:2/)
    .click();
  await expect(page.locator(".monaco-host")).toHaveAttribute("data-line", "2", {
    timeout: 30000,
  });
  await expect(page.locator(".view-lines").first()).toContainText("localNeedle");
  const line = page
    .locator(".monaco-host .view-line")
    .filter({ hasText: "localNeedle" })
    .first();
  await page.locator(".monaco-host").scrollIntoViewIfNeeded();
  await expect(line).toBeInViewport();
  await expect
    .poll(() => page.locator(".monaco-host").evaluate((el) => el.clientHeight))
    .toBeGreaterThanOrEqual(300);
  await page.setViewportSize({ width: 390, height: 810 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    390,
  );
  await page.getByRole("button", { name: "Back to overview", exact: true }).click();
  await expect(page.getByTestId("snapshot")).toHaveText(snapshot);
  await page.getByRole("button", { name: "Open navigation" }).click();
  const drawer = page.getByRole("dialog", { name: "Navigation" });
  await drawer.getByRole("button", { name: "Code Explorer", exact: true }).click();
  await expect(drawer).toBeHidden();
  await expect(page.locator(".monaco-host")).toBeVisible();
  await page.locator(".monaco-host").scrollIntoViewIfNeeded();
  await expect(line).toBeInViewport();
  await page.getByRole("button", { name: "Back to overview", exact: true }).click();
  await page.getByRole("button", { name: "Back to repositories" }).click();
  await expect(page).toHaveURL("/workspace/repositories");
  await page.reload();
  await page.getByRole("button", { name: /Open repository ·/ }).click();
  await expect(page.getByTestId("snapshot")).toHaveText(snapshot);
  await page.getByText("Back to repositories").click();
  await page
    .locator(".repo-card")
    .filter({ has: page.getByRole("button", { name: /Open repository ·/ }) })
    .getByText("Repository details")
    .click();
  await page.getByText("Remove local copy").click();
  await page.getByRole("alertdialog").getByText("Remove local copy", { exact: true }).click();
  await expect(page.getByRole("button", { name: /Open repository ·/ })).toHaveCount(0);
  expect(outbound).toEqual([]);
});
if (process.env.LIVE_GITHUB === "1")
  for (const repo of ["sindresorhus/p-limit", "RajvardhanDewasi/TriageDesk"]) {
    test("public " + repo, async ({ page }) => {
      test.setTimeout(150000);
      await page.goto("/workspace/import");
      await page.getByLabel("Repository URL").fill(repo);
      await page.getByText("Preview repository").click();
      await page.getByText("Import public repository").click({ timeout: 25000 });
      await page.getByText("Save local repository").click({ timeout: 90000 });
      await page.getByText("Open existing repository").click();
      const hash = await page.getByTestId("snapshot").innerText();
      const main = page.locator("main");
      await expect(main.getByText("Analysis complete · Saved locally")).toBeVisible({
        timeout: 45000,
      });
      console.log(
        "Semantic",
        await main
          .locator("section")
          .filter({ hasText: "Semantic analysis ·" })
          .first()
          .innerText()
          .then((s) => s.slice(0, 500)),
      );
      await main.getByRole("button", { name: "Impact Analyzer", exact: true }).click();
      await main.getByRole("button", { name: "Trace impact", exact: true }).click();
      await expect(main.getByText("Impact analysis complete.")).toBeVisible({ timeout: 30000 });
      await main.getByRole("button", { name: "Overview", exact: true }).click();
      console.log("GRAPH", repo, await main.getByTestId("graph-stats").innerText());
      await main.getByRole("button", { name: "Architecture", exact: true }).click();
      const canvas = main.getByTestId("import-canvas");
      await expect(canvas.locator(".graph-card").first()).toBeVisible({ timeout: 25000 });
      console.log("MAP", repo, await canvas.locator(".graph-card").count());
      expect(await canvas.locator(".graph-card").count()).toBeLessThanOrEqual(300);
      await main.getByRole("button", { name: "List view", exact: true }).click();
      await expect(main.getByText("Visible relationships")).toBeVisible();
      await main.getByRole("button", { name: "Dependency Explorer" }).click();
      await expect(main.getByText(/reachable nodes ·/)).toBeVisible();
      await main.getByRole("button", { name: "Overview", exact: true }).click();
      await main.getByText(/Unresolved references ·/).click();
      await main.getByRole("button", { name: "API Explorer" }).click();
      await expect(main.getByRole("heading", { name: "API Explorer" })).toBeVisible();
      await main.getByRole("button", { name: "Overview", exact: true }).click();
      console.log(
        repo,
        hash.slice(0, 40),
        await page.locator("main .facts").innerText(),
        await page.locator("main h2").first().innerText(),
      );
      await expect(page.locator("main h2").first()).toContainText("Import complete");
      await page.locator("main").getByText("Code Explorer").click();
      await main.getByLabel("Symbol kind").selectOption("Function");
      await main
        .getByRole("button", { name: / · (Function|Arrow) / })
        .first()
        .click();
      await main.getByText(/Find references ·/).click();
      await main.getByText(/Imports ·/).click();
      const def = main.getByRole("button", { name: /Go to definition ·/ }).first();
      if (repo.includes("TriageDesk")) {
        const candidates = main.getByRole("button", { name: / · (Function|Arrow) / });
        for (
          let i = 1;
          i < Math.min(40, await candidates.count()) && !(await def.isVisible());
          i++
        )
          await candidates.nth(i).click();
        await expect(def).toBeVisible();
      }
      if (await def.isVisible()) await def.click();
      const result = page
        .locator(".real-code section")
        .first()
        .locator("button.row")
        .filter({ hasText: /:\d+ · / })
        .first();
      await page.context().setOffline(true);
      try {
        await page.getByLabel("Search repository text").fill("export");
        await expect(result).toBeVisible({ timeout: 10000 });
      } finally {
        await page.context().setOffline(false);
      }
      await result.click();
      await expect(page.locator(".monaco-editor").first()).toBeVisible({ timeout: 30000 });
      await page.goto("/workspace/repositories");
      await page.reload();
      await page.getByRole("button", { name: /Open repository ·/ }).click();
      await expect(page.getByTestId("snapshot")).toHaveText(hash);
      await expect(main.getByText("Restored local analysis")).toBeVisible();
      await expect(main.getByTestId("graph-stats")).toBeVisible();
      await main.getByText("Reanalyze repository").click();
      await expect(main.getByText("Analysis complete · Saved locally")).toBeVisible({
        timeout: 45000,
      });
      await main.getByText("Reanalyze repository").click();
      await main.getByText("Cancel analysis", { exact: true }).click();
      await expect(main.getByText(/Analysis cancelled/)).toBeVisible();
      await page.getByText("Back to repositories").click();
      await page
        .locator(".repo-card")
        .filter({ has: page.getByRole("button", { name: /Open repository ·/ }) })
        .getByText("Repository details")
        .click();
      await page.getByText("Remove local copy").click();
      await page
        .getByRole("alertdialog")
        .getByText("Remove local copy", { exact: true })
        .click();
      await expect(page.getByRole("button", { name: /Open repository ·/ })).toHaveCount(0);
    });
  }
test("mocked GitHub cancellation and optional account outage leave local imports independent", async ({
  page,
}) => {
  const commit = "a".repeat(40);
  const user = {
    id: "test",
    login: "tester",
    name: "Test",
    image: null,
    email: null,
    createdAt: new Date().toISOString(),
  };
  await page.route("**/api/session", (r) =>
    r.fulfill({
      json: {
        state: "authenticated",
        fresh: true,
        expires: new Date(Date.now() + 600000).toISOString(),
        user,
      },
    }),
  );
  let payload: unknown;
  await page.route("**/api/repositories", (r) => {
    if (r.request().method() === "POST") {
      payload = r.request().postDataJSON();
      return r.fulfill({ status: 503 });
    }
    return r.fulfill({ json: { items: [] } });
  });
  await page.route("https://api.github.com/**", (r) => {
    const u = r.request().url();
    return r.fulfill({
      json: u.includes("commits/")
        ? { sha: commit, commit: { tree: { sha: commit } } }
        : u.includes("branches?")
          ? [{ name: "main" }]
          : u.includes("trees/")
            ? {
                truncated: false,
                tree: [
                  {
                    path: "hidden-test.ts",
                    type: "blob",
                    mode: "100644",
                    size: 12,
                    sha: commit,
                  },
                ],
              }
            : { private: false, default_branch: "main", size: 1, updated_at: "today" },
    });
  });
  let block = true;
  await page.route("https://raw.githubusercontent.com/**", async (r) => {
    if (block) await new Promise((resolve) => setTimeout(resolve, 1500));
    await r.fulfill({ body: "// sentinel\n" });
  });
  await page.goto("/workspace/import");
  await expect(page.getByRole("button", { name: "Test menu" })).toBeVisible();
  await page.getByLabel("Repository URL").fill("owner/project");
  await page.getByText("Preview repository").click();
  await page.getByText("Import public repository").click();
  await page.getByText("Cancel import", { exact: true }).click();
  await expect(page.getByText(/Import cancelled/)).toBeVisible();
  block = false;
  await page.getByText("Preview repository").click();
  await page.getByText("Import public repository").click();
  await page.getByText("Save local repository").click({ timeout: 15000 });
  await page.getByText("Open existing repository").click();
  await expect(page.getByText("Analysis complete · Saved locally")).toBeVisible({
    timeout: 30000,
  });
  await page.getByText("Save public metadata to account").click();
  await page.getByLabel("Public label").fill("Study");
  await page.getByText("Approve metadata").click();
  await expect(page.getByText(/Local copy unchanged/)).toBeVisible();
  expect(JSON.stringify(payload)).not.toMatch(/sentinel|hidden-test/);
  await page
    .getByRole("navigation", { name: "Workspace navigation" })
    .getByRole("link", { name: "Import Repository" })
    .click();
  await expect(page.getByLabel("Repository URL")).toBeVisible();
  await page.goto("/workspace/repositories");
  await expect(page.getByRole("button", { name: /Open repository ·/ })).toBeVisible();
  const imported = page.locator(".repo-card").filter({ hasText: "GitHub · Analysis cached" });
  await expect(imported).toContainText("main");
  await expect(imported).not.toContainText("PaperTrade");
});

test("unsaved imports stay open when leaving is cancelled", async ({ page }) => {
  await page.goto("/workspace/import");
  await page.getByText("Upload ZIP", { exact: true }).click();
  await page.getByLabel("Select archive").setInputFiles({
    name: "temporary.zip",
    mimeType: "application/zip",
    buffer: await archive(fixture),
  });
  await page.getByRole("button", { name: "Import ZIP" }).click();
  await page.getByRole("button", { name: "Explore in memory" }).click({ timeout: 20000 });
  const back = page.getByRole("button", { name: "Back to import" });
  page.once("dialog", (dialog) => dialog.dismiss());
  await back.click();
  await expect(page.getByTestId("snapshot")).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await back.click();
  await expect(page.getByRole("button", { name: "Import ZIP" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Select repository" }).first()).toBeVisible();
});

test("shared repository shortcuts keep real snapshots separate from PaperTrade", async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.goto("/workspace/import");
  const main = page.locator("main");
  await main.getByRole("button", { name: "Upload ZIP", exact: true }).click();
  await page.getByLabel("Select archive").setInputFiles({
    name: "lab.zip",
    mimeType: "application/zip",
    buffer: await archive(fixture),
  });
  await main.getByRole("button", { name: "Import ZIP" }).click();
  await main.getByText("Save local repository").click();
  await main.getByText("Open existing repository").click();
  await expect(main.getByText("Analysis complete · Saved locally")).toBeVisible({
    timeout: 30000,
  });
  const snapshot = await main.getByTestId("snapshot").innerText();
  await page.goto("/workspace");
  const cards = main.locator(".repo-card");
  const local = cards.filter({ hasText: "Analysis cached" });
  await expect(cards.first()).toContainText("Analysis cached");
  await expect(local).toContainText("2 files");
  await expect(local).toContainText("React");
  await expect(local).not.toContainText("PaperTrade");
  await local.getByRole("button", { name: "Architecture", exact: true }).click();
  await expect(main.locator(".import-map")).toBeVisible({ timeout: 20000 });
  await main.getByText("Back to dashboard").click();
  await main.getByText("Manage repositories").click();
  await page.getByLabel("Grid view").click();
  await page.setViewportSize({ width: 375, height: 810 });
  await expect(local).toBeVisible();
  expect(await local.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  await local.getByRole("button", { name: / actions$/ }).click();
  await page.getByRole("menuitem", { name: "Manage snapshots and storage" }).click();
  await expect(local.getByText(/Open latest snapshot/)).toContainText(snapshot.slice(0, 10));
  for (const [shortcut, title] of [
    ["Impact", "Impact Analyzer"],
    ["Quality", "Code Quality"],
    ["Code", "Code Explorer"],
  ] as const) {
    await local.getByRole("button", { name: shortcut, exact: true }).click();
    await expect(main.getByRole("button", { name: title, exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
      { timeout: 15000 },
    );
    await expect(main).not.toContainText("PaperTrade");
    if (shortcut === "Code")
      await expect(main.locator(".monaco-host")).toBeVisible({ timeout: 20000 });
    await main.getByText("Back to overview").click();
    await expect(main.getByTestId("snapshot")).toHaveText(snapshot);
    await main.getByText("Back to repositories").click();
  }
  const demo = cards.filter({ hasText: "Demo · Ready" });
  await expect(demo.locator(".repo-shortcuts a")).toHaveCount(5);
  await demo.getByRole("link", { name: "Code", exact: true }).click();
  await expect(main.locator(".source-lines .line-focus")).toContainText(
    "calculatePortfolioValue",
  );
  await page.setViewportSize({ width: 1280, height: 840 });
  await expect(
    main
      .locator(".monaco-host .view-line")
      .filter({ hasText: "calculatePortfolioValue" })
      .first(),
  ).toBeInViewport({ timeout: 20000 });
  await expect(main).not.toContainText("localNeedle");
  await page.getByRole("button", { name: "Change repository, PaperTrade" }).click();
  await page.getByRole("menuitem", { name: /ZIP · Local/ }).click();
  await expect(main.getByTestId("snapshot")).toHaveText(snapshot);
  await main.getByText("Back to repositories").click();
  await page
    .getByRole("navigation", { name: "Workspace navigation" })
    .getByText("Code Explorer", { exact: true })
    .click();
  await page
    .getByRole("dialog", { name: "Select a repository" })
    .getByText(/ZIP · Local/)
    .click();
  await expect(main.locator(".monaco-host")).toBeVisible({ timeout: 20000 });
});
