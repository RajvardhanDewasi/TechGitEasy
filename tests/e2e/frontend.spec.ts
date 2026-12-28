import { test, expect } from "@playwright/test";
import { demoHref as demo } from "../../src/features/workspace/routes";
test("browse and filter the sample and check imports without sending data", async ({
  page,
}) => {
  const external: string[] = [];
  page.on("request", (r) => {
    if (!r.url().startsWith("http://127.0.0.1") || r.url().includes("private-sentinel"))
      external.push(r.url());
  });
  await page.goto("/workspace");
  await page.getByRole("link", { name: "Open demo repository" }).press("Enter");
  await expect(page.getByText("Most connected modules")).toBeVisible();
  await page.goBack();
  await page.getByText("Manage repositories").click();
  await page.getByLabel("Search repositories").fill("private-sentinel");
  await expect(page.getByText("No matching repositories")).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await page.getByLabel("Grid view").click();
  await page.getByLabel("Repository type").selectOption("Personal");
  await expect(page.getByText("No personal imports")).toBeVisible();
  await page.locator("main").getByText("Import Repository").click();
  const url = page.getByLabel("Repository URL");
  await url.fill("https://evil.example/private-sentinel");
  await expect(page.getByText(/without credentials/)).toBeVisible();
  await url.fill("https://github.com/team/private-sentinel");
  await expect(page.getByText(/Format accepted/)).toBeVisible();
  await page.getByText("Upload ZIP").click();
  const input = page.getByLabel("Select archive");
  await input.setInputFiles({
    name: "private-sentinel.zip",
    mimeType: "application/zip",
    buffer: Buffer.from("fake archive"),
  });
  await page.getByRole("button", { name: "Remove" }).click();
  await page.getByText("Explore demo", { exact: true }).click();
  await page.getByText("Open demo repository").click();
  await expect(page).toHaveURL(new RegExp(demo() + "$"));
  expect(external).toEqual([]);
});

test("graph, code tabs, line focus and dependency paths", async ({ page }) => {
  await page.goto(demo("architecture"));
  await expect(page.locator(".graph-card").first()).toBeVisible({ timeout: 30000 });
  await page.getByLabel("Graph view").selectOption("Functions");
  await page.locator(".graph-card").filter({ hasText: "getSummary" }).click();
  await page.getByText("View source", { exact: true }).click();
  await expect(page.locator(".monaco-host")).toHaveAttribute("data-line", "5", {
    timeout: 30000,
  });
  await expect(page.locator(".monaco-editor").first()).toBeVisible();

  await page.locator(".file-row").filter({ hasText: "portfolio.ts" }).click();
  await page.getByRole("button", { name: /describePosition/ }).click();
  await expect(page.locator(".monaco-host")).toHaveAttribute("data-line", "7");
  await page.locator(".file-tabs").getByText("summary.ts").click();
  await page.getByLabel("Close portfolio.ts").click();
  await page.getByLabel("Go to line").fill("7");
  await page.getByLabel("Go to line").press("Enter");
  await expect(page.locator(".monaco-host")).toHaveAttribute("data-line", "7");
  await page.goto(demo("dependencies"));
  await page.getByLabel("Path endpoint").selectOption("route");
  await expect(page.locator("main")).toContainText("src/services/summary.ts:7");
  await page.getByText("Open architecture").click();
  await expect(page.locator(".graph-card[data-active=true]")).toContainText(
    "calculatePortfolioValue",
  );
});

test("assistant citations, impact paths and test checklist", async ({ page }) => {
  await page.goto(demo("assistant"));
  await page.getByLabel("Ask a sample question").fill("Unsupported");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText(/only answers/)).toBeVisible();
  await page.getByText("Where is portfolio value calculated?").click();
  await page.getByText("src/domain/portfolio.ts:4").click();
  await expect(page.locator(".monaco-host")).toHaveAttribute("data-line", "4", {
    timeout: 20000,
  });
  await page.getByText("Analyze impact", { exact: true }).click();
  await page.getByRole("button", { name: /getSummary.*Direct/ }).click();
  await expect(page.locator("main")).toContainText("src/services/summary.ts:7");
  await page.getByText("Review recommended tests").click();
  await expect(page.locator(".rank").first()).toHaveText("High");
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export checklist" }).click();
  expect((await pending).suggestedFilename()).toContain("tests-A");
  await page.goto(demo("impact") + "?compare=1");
  await expect(page.getByText(/Deleted · fee.test.ts/)).toBeVisible();
  await page.getByText("Review B test order").click();
  await expect(page.locator(".rank-0")).toHaveCount(2);
});

test("quality and API evidence, publications and persistent preferences", async ({ page }) => {
  await page.goto(demo("quality"));
  await page.getByLabel("Severity").selectOption("Note");
  await page.getByRole("button", { name: /Unused export/ }).click();
  await page.getByText("src/domain/portfolio.ts:9").click();
  await expect(page.locator(".monaco-host")).toHaveAttribute("data-line", "9", {
    timeout: 20000,
  });
  await page.goto(demo("api"));
  await page.getByLabel("HTTP method").selectOption("POST");
  await expect(page.getByText(/No matching endpoints/)).toBeVisible();
  await page.getByLabel("HTTP method").selectOption("GET");
  await expect(page.getByText("Inferred model · Position")).toBeVisible();
  await page.getByText("src/api/controller.ts:4").click();
  await expect(page.locator(".monaco-host")).toHaveAttribute("data-line", "4");
  for (const view of ["documentation", "reports"] as const) {
    await page.goto(demo(view));
    if (view === "reports") {
      await page.getByRole("button", { name: "Code quality" }).click();
      await page.getByRole("button", { name: "Generate report" }).click();
      await expect(
        page.getByText("Code quality generated locally", { exact: true }),
      ).toBeVisible();
    }
    const pending = page.waitForEvent("download");
    await page
      .locator(".publishing button.pill")
      .filter({ hasText: view === "reports" ? "JSON" : "Markdown" })
      .click();
    const file = await pending;
    expect(file.suggestedFilename()).toMatch(/papertrade-.*\.(md|json)$/);
    const stream = await file.createReadStream();
    let content = "";
    for await (const chunk of stream) content += chunk;
    expect(content).toContain("src/plugins/quote.ts:5");
  }
  await page.goto("/workspace/settings");
  await page.getByLabel("Font size").selectOption("18");
  await page.getByLabel("Default layout").selectOption("Horizontal");
  await page.reload();
  await expect(page.getByLabel("Default layout")).toHaveValue("Horizontal");
  await page.goto(demo("code"));
  await expect(page.locator(".view-lines").first()).toHaveCSS("font-size", "18px");
  await page.goto(demo("code") + "?id=missing");
  await expect(page.getByText("Source location unavailable")).toBeVisible();
});

test("responsive route review in both themes", async ({ page }) => {
  test.setTimeout(180000);
  const issues: string[] = [];
  page.on("pageerror", (e) => issues.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" || /hydration|did not match/i.test(m.text()))
      issues.push(m.text().slice(0, 300));
  });
  page.on("request", (r) => {
    if (/^https?:/.test(r.url()) && new URL(r.url()).hostname !== "127.0.0.1")
      issues.push(r.url());
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [name, ready] of Object.entries({
    dashboard: ".ws-sample",
    repositories: "article",
    import: "#url",
    overview: ".metrics",
    architecture: ".graph-card",
    code: ".monaco-editor",
    dependencies: ".browser-grid",
    assistant: "textarea",
    impact: ".graph-card",
    tests: ".rank",
    quality: ".box",
    api: ".split",
    documentation: ".paper",
    reports: ".paper",
    settings: ".ws-setting",
  })) {
    await page.setViewportSize({ width: 1440, height: 900 });
    const path =
      name === "dashboard"
        ? "/workspace"
        : ["repositories", "import", "settings"].includes(name)
          ? "/workspace/" + name
          : demo(name as Parameters<typeof demo>[0]);
    await page.goto(path);
    await expect(page.locator("main " + ready).first()).toBeVisible({ timeout: 20000 });
    await page.evaluate(() => document.fonts.ready);
    if (name === "architecture" || name === "impact") await page.waitForTimeout(350);
    const shot = async (suffix: string) =>
      page.screenshot({
        path: "playwright-report/ui-" + name + suffix + ".png",
        animations: "disabled",
      });
    await shot("");
    if (name === "architecture") {
      const rects = await page
        .locator(".graph-card")
        .evaluateAll((ns) => ns.map((n) => n.getBoundingClientRect().toJSON()));
      expect(
        rects.some((r, i) =>
          rects
            .slice(i + 1)
            .some(
              (t) =>
                r.left < t.right && t.left < r.right && r.top < t.bottom && t.top < r.bottom,
            ),
        ),
      ).toBe(false);
    }
    await page.locator("header").getByLabel("Use light theme").click();
    await shot("-light");
    await page.locator("header").getByLabel("Use dark theme").click();
    for (const width of [1920, 1440, 1280, 1024, 768, 390, 375]) {
      await page.setViewportSize({ width, height: width < 700 ? 812 : 900 });
      await page.evaluate(
        () =>
          new Promise<void>((done) =>
            requestAnimationFrame(() => requestAnimationFrame(() => done())),
          ),
      );
      const excess = await page
        .locator("main")
        .evaluate((el) =>
          Math.max(
            el.scrollWidth - el.clientWidth,
            document.documentElement.scrollWidth - innerWidth,
          ),
        );
      expect.soft(excess, name + " " + width).toBe(0);
      if (width === 375) await shot("-phone");
    }
    if (name === "reports") {
      await page.emulateMedia({ media: "print" });
      await expect(page.locator(".ws-side").first()).toBeHidden();
      await expect(page.locator(".paper")).toBeVisible();
      await page.pdf({ path: "playwright-report/demo-print.pdf", format: "A4" });
      await page.emulateMedia({ media: "screen" });
    }
  }
  expect(issues).toEqual([]);
});

test("keyboard graph list to report and back with evidence", async ({ page }) => {
  await page.goto(demo("overview"));
  await page.getByText("Open architecture →").press("Enter");
  await page.getByRole("button", { name: "List view" }).press("Enter");
  await page.getByRole("button", { name: /calculatePortfolioValue · Function/ }).press("Enter");
  await page.getByText("View source", { exact: true }).press("Enter");
  await page.getByText("Analyze impact", { exact: true }).press("Enter");
  await page.getByText("Review recommended tests").press("Enter");
  await page.getByText("Open test report").press("Enter");
  await expect(page.locator(".paper")).toContainText("tests/portfolio.test.ts");
  const file = page.waitForEvent("download");
  await page.getByRole("button", { name: "JSON" }).press("Enter");
  expect((await file).suggestedFilename()).toMatch(/test-recommendations/);
  await page.goBack();
  await expect(page.getByText("Suggested order")).toBeVisible();
  await page.goto(demo("architecture"));
  await expect(page.locator(".react-flow__minimap-node").first()).toBeVisible();
  await page.getByText("Relationship filters").click();
  await page.getByLabel("CALLS", { exact: true }).uncheck();
  await expect(page.locator(".legend")).toContainText("3 links");
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(page.locator(".legend")).toContainText("8 links");
});

test("mobile source tree and list evidence remain usable by touch", async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({
    baseURL,
    hasTouch: true,
    viewport: { width: 375, height: 812 },
  });
  await page.goto(demo("code"));
  await page.getByRole("button", { name: "Files", exact: true }).tap();
  await page.locator(".file-row").filter({ hasText: "summary.ts" }).tap();
  await expect(page.locator(".source-lines")).toContainText("getSummary");
  await page.getByRole("button", { name: "Inspector" }).tap();
  await page.getByRole("button", { name: /getSummary/ }).tap();
  await expect(page.locator(".source-lines .line-focus")).toContainText("getSummary");
  await page.locator("main").getByText("Architecture", { exact: true }).tap();
  await page.getByText("List view").tap();
  await page.getByRole("button", { name: /calculatePortfolioValue · Function/ }).tap();
  await page.getByText("View source", { exact: true }).tap();
  await expect(page.locator(".line-focus")).toContainText("calculatePortfolioValue");
  await page.close();
});

test("PaperTrade renders readable source on deep links, resize and editor remount", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(demo("code") + "?v=A&id=summary&line=7");
  const host = page.locator(".monaco-host");
  const source = host.locator(".view-line").filter({ hasText: "valueOf(position)" }).first();
  const readable = async () => {
    await expect(source).toBeInViewport({ timeout: 20000 });
    await expect.poll(() => host.evaluate((el) => el.clientHeight)).toBeGreaterThan(150);
  };
  await readable();
  await page.getByRole("button", { name: "Plain text", exact: true }).click();
  await expect(page.locator(".source-lines")).toContainText("calculatePortfolioValue");
  await page.getByRole("button", { name: "Monaco", exact: true }).click();
  await readable();
  await page.setViewportSize({ width: 390, height: 810 });
  await expect(page.locator(".source-lines .line-focus")).toBeInViewport();
  await page.setViewportSize({ width: 1280, height: 800 });
  await readable();
});
