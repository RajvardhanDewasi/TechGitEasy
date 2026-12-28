import { expect, test, type Page } from "@playwright/test";
import { globalPages, views, demoHref, root } from "../../src/features/workspace/routes";

function watch(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error" || /hydration|did not match/i.test(m.text()))
      errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (new URL(r.url()).hostname !== "127.0.0.1") errors.push(r.url());
  });
  page.on("worker", (worker) => errors.push(worker.url()));
  return errors;
}
async function snap(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: `playwright-report/workspace-${name}.png`,
    animations: "disabled",
  });
}
async function ready(page: Page, href = root) {
  await page.goto(href);
  await expect(page.locator("header [aria-pressed=true]")).toHaveCount(1);
}
test("workspace layouts, menus, theme and persistent sidebar", async ({ page }) => {
  const errors = watch(page);
  await ready(page);
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  for (const width of [375, 390, 768, 1024, 1280, 1920, 1440]) {
    await page.setViewportSize({
      width,
      height:
        width < 700
          ? 844
          : width === 768
            ? 1024
            : width === 1024
              ? 768
              : width === 1920
                ? 1080
                : 900,
    });
    await snap(page, String(width));
    await expect(page.locator(".ws-search")).toBeVisible();
    expect
      .soft(
        await page.locator(".ws-search").evaluate((el) => el.scrollHeight - el.clientHeight),
      )
      .toBe(0);
    expect.soft(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    expect
      .soft(
        await page
          .locator("#workspace-content")
          .evaluate((el) => el.scrollWidth - el.clientWidth),
      )
      .toBe(0);
  }
  await button("Select repository").click();
  await expect(page.getByRole("menu")).toContainText("PaperTrade");
  await snap(page, "selector");
  await page.getByRole("menuitem", { name: /PaperTrade/ }).click();
  await expect(page).toHaveURL(/papertrade\/overview$/);
  await expect(page.locator("header")).toContainText("main");
  await snap(page, "overview");
  await button("Change repository, PaperTrade").click();
  await page.getByRole("menuitem", { name: "Clear selection" }).click();
  await expect(page.locator("h1")).toHaveText("Dashboard");
  await button("Collapse sidebar").press("Enter");
  await expect(button("Expand sidebar")).toBeFocused();
  await expect(button("Expand sidebar")).toBeVisible();
  await page.reload();
  await expect(button("Expand sidebar")).toBeVisible();
  await snap(page, "collapsed");
  await page
    .getByRole("complementary")
    .getByRole("link", { name: "Repositories", exact: true })
    .hover();
  await expect(page.getByRole("tooltip")).toHaveText("Repositories");
  await page.keyboard.press("Control+b");
  await expect(button("Collapse sidebar")).toBeVisible();
  await button("Use light theme").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await snap(page, "light");
  await button("Guest Mode menu").click();
  await page.getByRole("menuitem", { name: "Appearance settings" }).click();
  await expect(page.locator("h1")).toHaveText("Settings");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  expect(errors).toEqual([]);
});

test("landing entry, guest navigation, all destinations and history", async ({ page }) => {
  const errors = watch(page);
  await page.goto("/");
  await page.locator("header").getByRole("link", { name: "Open Workspace" }).click();
  await expect(page.locator("h1")).toHaveText("Dashboard");
  const side = page.getByRole("complementary");
  await expect(side).toContainText("Guest Mode");
  await expect(page.locator(".marketing-bar,footer")).toHaveCount(0);
  const shell = await page.locator(".ws-shell").elementHandle();
  for (const pageInfo of Object.values(globalPages).slice(1)) {
    await side.getByRole("link", { name: pageInfo.label, exact: true }).click();
    await expect(page.locator("h1")).toHaveText(pageInfo.label);
    await expect(side.locator("[aria-current=page]")).toHaveAttribute("href", pageInfo.href);
  }
  await side.getByRole("button", { name: "Architecture", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Choose a repository to open Architecture");
  await dialog.getByRole("link", { name: /PaperTrade/ }).click();
  await expect(page.locator("h1")).toHaveText("Architecture");
  for (const view of views) {
    await side.getByRole("link", { name: view.label, exact: true }).click();
    await expect(page.locator("h1")).toHaveText(view.label);
    await expect(side.locator("[aria-current=page]")).toHaveAttribute(
      "href",
      demoHref(view.id),
    );
    await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toContainText(
      "PaperTrade" + view.label,
    );
  }
  expect(await shell?.evaluate((el) => el.isConnected)).toBe(true);
  await page.goBack();
  await expect(page.locator("h1")).toHaveText("Documentation");
  await page.goForward();
  await page.reload();
  await expect(page.locator("h1")).toHaveText("Reports");
  await page.getByRole("link", { name: "TechGitEasy home" }).click();
  await expect(page.locator(".landing-hero")).toBeVisible();
  await ready(page, "/workspace/unknown/code");
  await expect(page.locator("h1")).toHaveText("Repository unavailable");
  await expect(side.getByRole("link", { name: "Code Explorer" })).toHaveCount(0);
  await page.getByRole("link", { name: "Open repositories" }).click();
  await expect(page.locator("h1")).toHaveText("Repositories");
  expect(errors).toEqual([]);
});

test("command filtering, execution, shortcuts and protected inputs", async ({ page }) => {
  const errors = watch(page);
  await ready(page);
  const trigger = page.getByRole("button", { name: "Open command palette" });
  const search = page.getByRole("combobox", { name: "Workspace commands" });
  const dialog = page.getByRole("dialog");
  await trigger.focus();
  await page.keyboard.press("Control+k");
  await expect(search).toBeFocused();
  await snap(page, "palette");
  await search.fill("zzznothing");
  await expect(dialog).toContainText("No commands found");
  await search.press("Control+b");
  await search.press("?");
  await expect(search).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Collapse sidebar" })).toBeVisible();
  await expect(trigger).toBeFocused();
  await page.keyboard.press("?");
  await expect(dialog).toContainText("Keyboard shortcuts");
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await trigger.click();
  await search.fill("Open Code Explorer");
  await search.press("Enter");
  await expect(dialog).toContainText("Select a repository");
  await dialog.getByRole("link", { name: /PaperTrade/ }).click();
  await expect(page.locator("h1")).toHaveText("Code Explorer");
  await page.keyboard.press("Control+k");
  await search.fill("Impact");
  await search.press("Enter");
  await expect(page.locator("h1")).toHaveText("Impact Analysis");
  await page.keyboard.press("Meta+k");
  await expect(search).toBeVisible();
  await search.press("ArrowDown");
  await expect(dialog.locator("[cmdk-item][data-selected=true]")).toHaveText(
    "Open Repositories",
  );
  await search.press("Enter");
  await expect(page.locator("h1")).toHaveText("Repositories");
  expect(errors).toEqual([]);
});

test.describe("mobile workspace", () => {
  test.use({ hasTouch: true, viewport: { width: 375, height: 812 } });
  test("drawer navigation and focus return", async ({ page }) => {
    const errors = watch(page);
    await ready(page, demoHref());
    const menu = page.getByRole("button", { name: "Open navigation" });
    const dialog = page.getByRole("dialog");
    await menu.tap();
    await expect(dialog).toBeVisible();
    await snap(page, "mobile");
    await dialog.getByRole("button", { name: "Use light theme" }).tap();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await dialog.getByRole("button", { name: "Use dark theme" }).tap();
    await dialog.getByRole("button", { name: "Close", exact: true }).tap();
    await expect(menu).toBeFocused();
    await menu.tap();
    await dialog.getByRole("link", { name: "Code Explorer", exact: true }).tap();
    await expect(dialog).toBeHidden();
    await expect(page.locator("h1")).toHaveText("Code Explorer");
    expect(await page.locator("main").evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(
      0,
    );
    await page.getByRole("button", { name: "Open command palette" }).tap();
    await expect(dialog).toBeVisible();
    await snap(page, "mobile-commands");
    await dialog.getByRole("button", { name: "Close", exact: true }).tap();
    await expect(dialog).toBeHidden();
    await menu.tap();
    await dialog.getByRole("button", { name: /Change repository/ }).tap();
    await page.getByRole("menuitem", { name: "Clear selection" }).tap();
    await expect(page.locator("h1")).toHaveText("Dashboard");
    await expect(menu).toBeFocused();
    expect(errors).toEqual([]);
  });
});

test("commands for guest preferences, demo and return to home", async ({ page }) => {
  const errors = watch(page);
  await ready(page);
  async function run(label: string) {
    await page.keyboard.press("Control+k");
    const input = page.getByRole("combobox", { name: "Workspace commands" });
    await input.fill(label);
    await input.press("Enter");
    await expect(input).toBeHidden();
  }
  await run("Switch Theme");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await run("Toggle Sidebar");
  await expect(page.getByRole("button", { name: "Expand sidebar" })).toBeVisible();
  await run("Open Demo Repository");
  await expect(page.locator("h1")).toHaveText("Overview");
  await run("Open Dependency Explorer");
  await expect(page.locator("h1")).toHaveText("Dependencies");
  await run("Return to Landing Page");
  await expect(page.locator(".landing-hero")).toBeVisible();
  expect(errors).toEqual([]);
});

test("long nested breadcrumb stays on one line at intermediate widths", async ({ page }) => {
  const errors = watch(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await ready(page, demoHref("documentation"));
  for (const width of [1280, 1141, 1024, 960, 768, 701, 390, 375]) {
    await page.setViewportSize({ width, height: 844 });
    const nav = page.locator(".ws-bar");
    await expect(nav.getByText("Documentation")).toBeInViewport();
    expect
      .soft(await nav.evaluate((el) => el.scrollWidth - el.clientWidth), String(width))
      .toBe(0);
    expect
      .soft(await nav.locator(".ws-search").evaluate((el) => el.scrollHeight - el.clientHeight))
      .toBe(0);
    await expect(nav.getByRole("button", { name: "Guest Mode menu" })).toBeInViewport();
  }
  expect(errors).toEqual([]);
});

test("theme and overflow across phone tablet and desktop", async ({ page }) => {
  const errors = watch(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await ready(page, demoHref());
  for (const theme of ["dark", "light"]) {
    if (theme === "light")
      await page.getByRole("button", { name: "Use light theme", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await snap(page, theme + "-" + width);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    }
  }
  expect(errors).toEqual([]);
});

test("workspace back links preserve the demo snapshot and support deep links", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 650 });
  await ready(page, demoHref("quality") + "?v=B");
  const main = page.locator("main");
  const back = (to: string) =>
    main.getByRole("link", { name: "Back to " + to, exact: true }).click();
  await back("overview");
  await expect(page).toHaveURL(demoHref() + "?v=B");
  await back("repositories");
  await main.getByLabel("Search repositories").fill("Paper");
  await main.getByRole("button", { name: "Clear filters" }).click();
  await expect(main.getByLabel("Search repositories")).toHaveValue("");
  await back("dashboard");
  await expect(page).toHaveURL(root);
  await ready(page, root + "/settings");
  await main.evaluate((el) => el.scrollTo(0, el.scrollHeight));
  await page.getByRole("button", { name: "Back to top" }).click();
  await expect(main).toBeFocused();
  await expect.poll(() => main.evaluate((el) => el.scrollTop)).toBe(0);
  await back("dashboard");
  await back("home");
  await expect(page).toHaveURL("/");
});
