import { test, expect } from "@playwright/test";
test("settings previews, browser preferences, search, reset and responsive links", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto("/workspace/settings#appearance");
  const main = page.locator("main");
  const btn = (name: string) => main.getByRole("button", { name, exact: true });
  const tab = (name: string) => main.getByRole("link", { name, exact: true }).click();
  const toggle = async (name: string, value: boolean) => {
    const control = main.getByRole("switch", { name, exact: true });
    await control.click();
    await expect(control).toHaveAttribute("aria-checked", String(value));
  };
  await expect(btn("Dark")).toHaveAttribute("aria-pressed", "true");
  const shot = (name: string) =>
    page.screenshot({
      path: "playwright-report/prefs-" + name + ".png",
      animations: "disabled",
    });
  await shot("dark");
  for (const name of ["System", "Light", "Dark", "Light"]) {
    await btn(name).click();
    await expect(btn(name)).toHaveAttribute("aria-pressed", "true");
  }
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await btn("Compact").click();
  await toggle("Collapsed sidebar", true);
  await toggle("Reduce motion", true);
  await page.reload();
  await expect(btn("Compact")).toHaveAttribute("aria-pressed", "true");
  await toggle("Collapsed sidebar", false);
  await shot("light");
  await tab("Code Editor");
  for (const value of ["12", "18", "20", "16"])
    await main.getByLabel("Font size").selectOption(value);
  for (const value of ["Light", "Workspace", "Dark"])
    await main.getByLabel("Editor theme").selectOption(value);
  await toggle("Editor minimap", true);
  await toggle("Word wrap", false);
  await toggle("Line numbers", false);
  await page.reload();
  await expect(main.getByLabel("Font size")).toHaveValue("16");
  await expect(main.locator(".pref-code aside")).toBeVisible();
  await expect(main.locator(".pref-code")).toHaveAttribute("data-dark", "true");
  await shot("editor");
  await btn("Reset").click();
  await expect(main.getByLabel("Font size")).toHaveValue("14");
  await tab("Graph");
  await btn("Horizontal").click();
  await btn("index.ts").click();
  await expect(btn("index.ts")).toHaveAttribute("aria-pressed", "true");
  for (const name of ["Edge labels", "Minimap", "Animate zoom"]) await toggle(name, false);
  await page.reload();
  await expect(btn("Horizontal")).toHaveAttribute("aria-pressed", "true");
  await expect(main.locator(".pref-map small")).toHaveCount(0);
  await btn("Reset").click();
  await expect(btn("Vertical")).toHaveAttribute("aria-pressed", "true");
  const search = main.getByPlaceholder("Search settings");
  await search.fill("zzzzzz");
  await expect(main.getByText(/No matching settings/)).toBeVisible();
  await search.fill("word wrap");
  await expect(main.getByLabel("Font size")).toBeVisible();
  await search.press("Escape");
  await tab("Appearance");
  await btn("Reset workspace preferences").click();
  await page
    .getByRole("alertdialog")
    .getByText("Reset workspace preferences", { exact: true })
    .click();
  await expect(btn("Dark")).toHaveAttribute("aria-pressed", "true");
  for (const width of [768, 375, 320]) {
    await page.setViewportSize({ width, height: 850 });
    for (const value of [
      "profile",
      "appearance",
      "editor",
      "graph",
      "storage",
      "privacy",
      "account",
      "about",
    ]) {
      await main.getByLabel("Settings section", { exact: true }).selectOption(value);
      await expect(page).toHaveURL(new RegExp("#" + value + "$"));
      if (width === 375 && ["editor", "appearance", "graph"].includes(value))
        await shot(value + "375");
      expect
        .soft(await main.evaluate((el) => el.scrollWidth - el.clientWidth), value + width)
        .toBeLessThanOrEqual(1);
    }
  }
  await expect(main.getByText("Built by Rajvardhan Dewasi")).toBeVisible();
  await expect(main).not.toContainText(/capstone|PaperTrade/i);
});
test("disabled pages are absent from navigation and direct links recover", async ({ page }) => {
  for (const id of ["quality", "documentation", "reports"]) {
    await page.goto("/workspace/" + id);
    await expect(page).toHaveURL("/workspace");
    await page.goto("/workspace/local/" + id);
    await expect(page).toHaveURL("/workspace/repositories");
  }
  await expect(
    page.getByRole("group", { name: "Explore" }).getByText("API Explorer"),
  ).toBeVisible();
  await expect(page.locator("body")).not.toContainText(
    /Code Quality|Documentation|Reports|Insights/,
  );
  await page.keyboard.press("Control+k");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("API Explorer");
  await expect(dialog).not.toContainText(/Code Quality|Documentation|Reports/);
});
