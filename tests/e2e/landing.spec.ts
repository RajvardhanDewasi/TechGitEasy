import { expect, test, type Page } from "@playwright/test";

function monitor(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" || /hydrat|did not match/i.test(m.text())) errors.push(m.text());
  });
  page.on("request", (req) => {
    if (new URL(req.url()).hostname !== "127.0.0.1") errors.push(req.url());
  });
  page.on("worker", (worker) => errors.push(worker.url()));
  return errors;
}
test("responsive home, both themes and local links", async ({ page }) => {
  const errors = monitor(page);
  await page.goto("/");
  await expect(page).toHaveTitle("TechGitEasy — Understand Your Codebase");
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
    "content",
    await page.title(),
  );
  await expect(page.locator("header [aria-pressed=true]")).toHaveCount(1);
  await page.evaluate(() => document.fonts.ready);
  const snapshot = async (name: string) =>
    page.screenshot({ path: `playwright-report/landing-${name}.png`, animations: "disabled" });
  for (const width of [1440, 1920, 1280, 1024, 768, 390, 375]) {
    await page.setViewportSize({
      width,
      height:
        width < 500
          ? 844
          : width === 768
            ? 1024
            : width === 1024
              ? 768
              : width === 1920
                ? 1080
                : 900,
    });
    await expect(page.locator(".graph-stage .map-node")).toHaveCount(10);
    await expect(page.locator(".graph-stage")).toBeVisible();
    await snapshot(String(width));
    expect.soft(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    const issues = await page.locator(".graph-stage .map-node").evaluateAll((nodes) =>
      nodes
        .filter((node, i) => {
          const rect = node.getBoundingClientRect();
          return (
            node.scrollWidth > node.clientWidth + 1 ||
            nodes.slice(i + 1).some((n) => {
              const b = n.getBoundingClientRect();
              return (
                rect.left < b.right &&
                rect.right > b.left &&
                rect.top < b.bottom &&
                rect.bottom > b.top
              );
            })
          );
        })
        .map((node) => node.textContent),
    );
    expect.soft(issues, String(width)).toEqual([]);
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const [id, selector] of [
      ["demo", ".demo-window"],
      ["features", ".feature-grid"],
      ["impact", ".impact-example"],
      ["assistant", ".conversation"],
      ["how", ".workflow"],
      ["architecture", ".pipeline"],
      ["faq", "details"],
    ] as const) {
      const section = page.locator("#" + id);
      await section.scrollIntoViewIfNeeded();
      await expect(section.locator(selector).first()).toBeVisible({ timeout: 15000 });
      expect
        .soft(await page.evaluate(() => document.documentElement.scrollWidth), id)
        .toBe(width);
      await section.screenshot({
        style: ".marketing-bar,.landing-skip{visibility:hidden}",
        path: `playwright-report/${id}-${width}.png`,
      });
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: `playwright-report/full-${width}.png`,
      fullPage: true,
      animations: "disabled",
    });
  }
  await page.locator("header").getByRole("button", { name: "Use light theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.evaluate(() => window.scrollTo(0, 0));
  await snapshot("light");
  await page.setViewportSize({ width: 390, height: 844 });
  await snapshot("light-mobile");
  expect(
    await page.locator("a").evaluateAll((links) =>
      links
        .filter((link): link is HTMLAnchorElement => link instanceof HTMLAnchorElement)
        .filter((a) =>
          a.hash
            ? !document.getElementById(a.hash.slice(1))
            : ![
                "/sandbox",
                "/workspace/import",
                "/design-system",
                "/workspace",
                "/login",
              ].includes(a.pathname),
        )
        .map((a) => a.href),
    ),
  ).toEqual([]);
  await expect(
    page.getByRole("link", { name: "Import a repository", exact: true }),
  ).toHaveAttribute("href", "/workspace/import");
  expect(errors).toEqual([]);
});

test("trace, inspect, reset and use the keyboard or list to change focus", async ({ page }) => {
  const errors = monitor(page);
  await page.goto("/");
  const map = page.locator(".graph-stage");
  await expect(map.locator(".map-node")).toHaveCount(10);
  const node = (id: string) => map.locator(`[data-id="${id}"]`);
  await expect(node("value")).toHaveAttribute("aria-pressed", "true");
  await expect(node("summary")).toHaveAttribute("data-visual", "direct");
  await expect(node("route")).toHaveAttribute("data-visual", "indirect");
  await expect(node("ui")).toHaveAttribute("data-visual", "inferred");
  await expect(node("model")).toHaveAttribute("data-visual", "muted");
  await expect(map.locator(".map-totals strong")).toHaveText(["2", "3", "1", "2"]);
  await node("auth").hover();
  await expect(node("loginTest")).toHaveAttribute("data-visual", "direct");
  await expect(map.locator(".dependency-map")).toHaveAttribute("data-guide", "false");
  await node("auth").click();
  await map.locator("summary").click();
  await expect(map.locator(".impact-names")).toContainText("login.test.ts");
  await map.getByRole("button", { name: /Reset/ }).click();
  await expect(map.locator(".map-node[aria-pressed=true]")).toHaveCount(0);
  await node("ui").press("ArrowRight");
  await expect(node("route")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(map.locator(".map-totals strong")).toHaveText(["0", "0", "1", "0"]);
  await map.getByRole("button", { name: "List" }).click();
  await expect(map.getByRole("listitem")).toHaveCount(10);
  await map.getByRole("button", { name: "summary.ts", exact: true }).click();
  await map.getByRole("button", { name: "Graph" }).click();
  await expect(node("summary")).toHaveAttribute("aria-pressed", "true");
  expect(errors).toEqual([]);
});

test("navigate the demo, switch files and views, and explore the capabilities", async ({
  page,
}) => {
  const errors = monitor(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const header = page.locator("header");
  const demo = page.locator("#demo");
  await page.locator(".landing-hero").getByRole("link", { name: "Explore Demo" }).click();
  await expect(page).toHaveURL(/#demo$/);
  await expect(demo.locator(".diagram")).toBeInViewport();
  await demo
    .getByRole("navigation")
    .getByRole("button", { name: "login.ts", exact: true })
    .click();
  await demo.getByRole("tab", { name: "Impact Analysis" }).click();
  await expect(demo.getByRole("tabpanel")).toContainText("login.test.ts");
  await demo.getByRole("tab", { name: "Source Code" }).click();
  await expect(demo.locator("pre")).toContainText("function requireUser");
  await demo.getByRole("tab", { name: "Dependencies" }).click();
  await demo.getByRole("button", { name: /summary.ts .*calculatePortfolioValue/ }).click();
  await expect(demo.locator("pre")).toContainText("valueOf(position)");
  await demo.getByRole("tab", { name: "Architecture" }).click();
  await expect(demo.locator(".map-node[aria-pressed=true]")).toHaveAccessibleName("summary.ts");
  const features = header.getByRole("link", { name: "Features" });
  await features.click();
  await expect(features).toHaveAttribute("aria-current", "location");
  const tabs = page.locator("#features");
  await tabs.getByRole("tab").first().focus();
  for (const content of [
    "HANDLED_BY",
    "valueOf",
    "Simulate a change",
    "prewritten answers",
    "summary.test.ts",
    "Complexity",
  ]) {
    await expect(tabs.getByRole("tabpanel")).toContainText(content);
    await page.keyboard.press("ArrowDown");
  }
  for (const name of ["How it works", "Architecture", "FAQ"]) {
    const link = header.getByRole("link", { name });
    await link.click();
    await expect(link).toHaveAttribute("aria-current", "location");
  }
  const questions = page.locator("#faq summary");
  await expect(questions).toHaveCount(9);
  for (const question of await questions.all()) {
    await question.press("Enter");
    await expect(page.locator("#faq details[open] p")).toBeVisible();
    await question.press("Enter");
  }
  await page.getByRole("link", { name: "Explore Interactive Demo" }).click();
  await expect(demo.locator("h2")).toBeInViewport();
  expect(errors).toEqual([]);
});

test("simulate rounding, reset and read the five prewritten answers with local evidence", async ({
  page,
}) => {
  const errors = monitor(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#impact");
  const impact = page.locator("#impact");
  await impact.getByRole("button", { name: "Simulate Change" }).click();
  await expect(impact.locator(".new-line").first()).toContainText("roundCents");
  await expect(impact.locator(".evidence")).toContainText("GET /portfolio");
  await expect(impact.locator(".evidence")).toContainText("Inferred");
  await expect(impact.locator(".evidence")).toContainText("summary.test.ts");
  await impact.screenshot({
    style: ".marketing-bar,.landing-skip{visibility:hidden}",
    path: "playwright-report/simulated.png",
  });
  await impact.getByRole("button", { name: "Reset" }).click();
  await expect(impact.locator(".new-line,.evidence")).toHaveCount(0);
  const conversation = page.locator("#assistant");
  await conversation.scrollIntoViewIfNeeded();
  const prompts = conversation.locator("button[aria-pressed]");
  await expect(prompts).toHaveCount(5);
  for (const [index, phrase] of [
    "units by price",
    "requireUser",
    "alias",
    "full suite",
    "as JSON",
  ].entries()) {
    await prompts.nth(index).click();
    await expect(conversation.locator(".answer")).toContainText(phrase);
    for (const cite of await conversation.locator(".citations button").all()) {
      const [name, line] = (await cite.innerText()).split(":");
      await cite.click();
      await expect(conversation.locator("pre .text-primary")).toHaveCount(1);
      await expect(conversation.locator("figcaption")).toContainText(name!);
      expect(
        (await conversation.locator("pre").innerText()).split("\n")[Number(line) - 1]?.trim(),
      ).toBeTruthy();
      await cite.click();
      await expect(conversation.locator("pre")).toHaveCount(0);
    }
  }
  expect(errors).toEqual([]);
});

test.describe("phone", () => {
  test.use({ hasTouch: true, viewport: { width: 375, height: 812 } });
  test("tap to inspect, navigate with the sheet and select a source", async ({ page }) => {
    const errors = monitor(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const map = page.locator(".graph-stage");
    await map.locator('[data-id="model"]').tap();
    await expect(map.locator(".selection")).toContainText("position.ts");
    await expect(map.locator(".map-node").first()).toHaveCSS("animation-name", "none");
    await page.getByRole("button", { name: "Open navigation" }).tap();
    const sheet = page.getByRole("dialog");
    await sheet.getByRole("button", { name: "Use light theme" }).tap();
    await sheet.getByRole("link", { name: "Interactive Demo" }).tap();
    await expect(sheet).toBeHidden();
    await expect(page.locator("#demo h2")).toBeInViewport();
    await page.getByLabel("Sample file").selectOption("ui");
    await page.getByRole("tab", { name: "Source Code" }).tap();
    await expect(page.locator("#demo pre")).toContainText("fetch(");
    await expect(page.evaluate(() => document.documentElement.scrollWidth)).resolves.toBe(375);
    expect(errors).toEqual([]);
  });
});

test("guided animation settles, navigation pauses offscreen motion and returns to the hero", async ({
  page,
}) => {
  const errors = monitor(page);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const hero = page.locator(".landing-hero");
  await expect(hero.locator(".wide-wires .wire-pulse").first()).toHaveCSS(
    "animation-name",
    "trace",
  );
  await expect
    .poll(() =>
      hero.evaluate(
        (root) =>
          root.getAnimations({ subtree: true }).filter((a) => a.playState === "running").length,
      ),
    )
    .toBe(0);
  await expect(hero.locator(".impact-strip")).toHaveCSS("opacity", "1");
  await hero.getByRole("link", { name: "How it works" }).click();
  await expect(page.locator("#how h2")).toBeInViewport();
  await expect(hero).toHaveAttribute("data-paused", "");
  await expect(page.locator("header")).toBeInViewport();
  await page.locator("header a[href='#top']").click();
  await expect(hero.locator("h1")).toBeInViewport();
  await expect(hero).not.toHaveAttribute("data-paused", "");
  expect(errors).toEqual([]);
});
