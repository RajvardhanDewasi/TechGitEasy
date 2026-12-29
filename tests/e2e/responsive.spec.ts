import { test, expect } from "@playwright/test";
import { views, globalPages } from "../../src/features/workspace/routes";
test("public and workspace routes fit narrow screens and intermediate widths", async ({
  page,
}) => {
  test.setTimeout(180000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const route of [
    "/",
    "/login",
    "/sandbox",
    ...Object.values(globalPages).map((p) => p.href),
    ...views.map((v) => "/workspace/papertrade/" + v.id),
  ]) {
    await page.goto(route);
    if (route === "/sandbox") await expect(page).toHaveURL("/workspace/import");
    if (route.includes("/papertrade/")) await expect(page).toHaveURL("/workspace/repositories");
    await page.locator("main").first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    if (route.includes("/papertrade/"))
      await expect(page.locator("main h1").first()).toBeVisible();
    for (const width of [320, 360, 701, 912, 1024, 1152, 1440]) {
      await page.setViewportSize({ width, height: 740 });
      const overflow = await page.evaluate(async () => {
        await new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        );
        return [
          document.documentElement,
          ...document.querySelectorAll<HTMLElement>(
            "#workspace-content,.ws-bar,.ws-page,.marketing-bar",
          ),
        ]
          .filter((e) => e.scrollWidth > e.clientWidth + 1)
          .map((e) => [
            e.className || e.id,
            e.scrollWidth - e.clientWidth,
            Array.from(e.querySelectorAll("*"))
              .find((x) => x.getBoundingClientRect().right > innerWidth + 1)
              ?.outerHTML.slice(0, 85),
          ]);
      });
      expect.soft(overflow, route + " at " + width).toEqual([]);
    }
  }
  expect(errors).toEqual([]);
});
