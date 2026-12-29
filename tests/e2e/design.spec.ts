import { expect, test } from "@playwright/test";
import { components } from "../../src/components/landing/snapshot";
const production = process.env.E2E_PRODUCTION === "1";
test("only exposes the design system during development", async ({ page }) => {
  await page.goto("/");
  const link = page.getByRole("link", { name: "Design system" });
  if (production) {
    await expect(link).toHaveCount(0);
    const response = await page.goto("/design-system");
    await expect(page.getByText("Page not found")).toBeVisible();
    expect(response?.status()).toBe(404);
  } else {
    await link.click();
    await expect(page.getByRole("heading", { name: "Brand identity" })).toBeVisible();
  }
});
if (!production) {
  test("review both themes, saved preferences, system and five breakpoints", async ({
    page,
  }) => {
    const problems: string[] = [];
    page.on("pageerror", (error) => problems.push(error.message));
    page.on("console", (msg) => {
      if (msg.type() === "error" || /hydrat|did not match/i.test(msg.text()))
        problems.push(msg.text());
    });
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
    await page.goto("/design-system");
    const root = page.locator("html");
    await expect(root).toHaveAttribute("data-theme", "dark");
    for (const theme of ["dark", "light"]) {
      await page.getByRole("button", { name: "Use " + theme + " theme" }).click();
      await page.reload();
      await expect(root).toHaveAttribute("data-theme", theme);
      await expect(
        page.getByRole("button", { name: "Use " + theme + " theme" }),
      ).toHaveAttribute("aria-pressed", "true");
      await page.evaluate(() => document.fonts.ready);
      for (const width of [375, 768, 1024, 1440, 1920]) {
        await page.setViewportSize({ width, height: width < 800 ? 844 : 960 });
        expect
          .soft(
            await page.evaluate(() => document.documentElement.scrollWidth),
            theme + " " + width,
          )
          .toBe(width);
        await page.screenshot({ path: `playwright-report/preview-${theme}-${width}.png` });
      }
      await page.locator("#graph").screenshot({ path: `playwright-report/graph-${theme}.png` });
      await page.evaluate(() => window.scrollTo(0, 0));
    }
    await page.getByRole("button", { name: "Use system theme" }).click();
    await expect(root).toHaveAttribute("data-theme", "light");
    await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
    await expect(root).toHaveAttribute("data-theme", "dark");
    await page.reload();
    await expect(page.getByRole("button", { name: "Use system theme" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.getByRole("button", { name: "Replay motion" }).click();
    await expect(page.getByText("Reduced motion")).toBeVisible();
    await expect(page.locator(".spinner")).toHaveCSS("animation-name", "none");
    expect(problems).toEqual([]);
  });
  test("keyboard controls, focus restoration, feedback, clipboard and mobile navigation", async ({
    page,
    context,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/design-system");
    const button = (name: string) => page.getByRole("button", { name, exact: true });
    await button("Toggle construction grid").click();
    await expect(button("Toggle construction grid")).toHaveAttribute("aria-pressed", "false");
    await page.keyboard.press("Control+k");
    await page.getByRole("combobox", { name: "Design system sections" }).fill("Dropdown menu");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#navigation$/);
    await button("Files").focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("menuitem", { name: "Files" })).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("menuitem", { name: "Symbols" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(button("Symbols")).toBeVisible();
    await page.getByRole("tab", { name: "Source" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("tabpanel")).toContainText("summary.ts");
    await button("Open dialog").click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(button("Open dialog")).toBeFocused();
    await button("Open sheet").click();
    await button("Close").click();
    await button("Remove example").click();
    await expect(button("Cancel")).toBeFocused();
    await button("Remove").click();
    await button("Restore example").click();
    await button("Popover").click();
    await expect(page.getByRole("dialog")).toContainText("inspect.tsx");
    await page.keyboard.press("Escape");
    await button("Show toast").click();
    await expect(page.getByText("Demo notification", { exact: true }).first()).toBeVisible();
    await button("Copy source").click();
    await expect
      .poll(() =>
        page.evaluate(async () =>
          (await navigator.clipboard.readText()).replaceAll("\r\n", "\n"),
        ),
      )
      .toBe(components.inspect.code);
    await page.setViewportSize({ width: 375, height: 844 });
    await button("Show sections").click();
    await page.getByRole("link", { name: "Form controls" }).click();
    await expect(page).toHaveURL(/#forms$/);
    await page.getByLabel("Sample name").focus();
    await page.keyboard.press("Tab");
    await expect(page.getByText("A name is required.")).toBeVisible();
    expect(errors).toEqual([]);
  });
}
