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
      ["preview", ".demo-window"],
      ["features", ".feature-grid"],
      ["impact", ".impact-example"],
      ["assistant", ".conversation"],
      ["how", ".workflow"],
      ["privacy", ".pipeline"],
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
        .filter((a) => {
          if (a.origin !== location.origin)
            return ![
              "https://github.com/RajvardhanDewasi",
              "https://github.com/RajvardhanDewasi/TechGitEasy",
              "https://github.com/RajvardhanDewasi/TechGitEasy/issues/new",
            ].includes(a.href);
          if (a.pathname === "/workspace/repositories")
            return !/^#tool-(architecture|code|dependencies|impact|api)$/.test(a.hash);
          if (a.pathname === "/workspace" && a.hash === "#shortcuts") return false;
          if (a.hash) return !document.getElementById(a.hash.slice(1));
          return ![
            "/sandbox",
            "/workspace/import",
            "/design-system",
            "/workspace",
            "/login",
          ].includes(a.pathname);
        })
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
  await expect(node("network")).toHaveAttribute("aria-pressed", "true");
  await expect(node("trace")).toHaveAttribute("data-visual", "direct");
  await expect(node("review")).toHaveAttribute("data-visual", "indirect");
  await expect(node("inspect")).toHaveAttribute("data-visual", "indirect");
  await expect(node("build")).toHaveAttribute("data-visual", "muted");
  await expect(map.locator(".map-totals strong")).toHaveText(["2", "4", "2"]);
  await node("model").hover();
  await expect(node("modelTest")).toHaveAttribute("data-visual", "direct");
  await expect(map.locator(".dependency-map")).toHaveAttribute("data-guide", "false");
  await node("model").click();
  await map.locator("summary").click();
  await expect(map.locator(".impact-names")).toContainText("semantic.test.ts");
  await map.getByRole("button", { name: /Reset/ }).click();
  await expect(map.locator(".map-node[aria-pressed=true]")).toHaveCount(0);
  await node("inspect").press("ArrowRight");
  await expect(node("review")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(map.locator(".map-totals strong")).toHaveText(["1", "0", "0"]);
  await map.getByRole("button", { name: "List" }).click();
  await expect(map.getByRole("listitem")).toHaveCount(10);
  await map.getByRole("button", { name: "trace.ts", exact: true }).click();
  await map.getByRole("button", { name: "Graph", exact: true }).click();
  await expect(node("trace")).toHaveAttribute("aria-pressed", "true");
  expect(errors).toEqual([]);
});

test("navigate the demo, switch files and views, and explore the capabilities", async ({
  page,
}) => {
  const errors = monitor(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const header = page.locator("header");
  const demo = page.locator("#preview");
  await page
    .locator(".landing-hero")
    .getByRole("link", { name: "Explore Architecture" })
    .click();
  await expect(page).toHaveURL(/#architecture$/);
  await page.locator("footer a[href='#preview']").click();
  await expect(demo.locator(".diagram")).toBeInViewport();
  await demo
    .getByRole("navigation")
    .getByRole("button", { name: "model.ts", exact: true })
    .click();
  await demo.getByRole("tab", { name: "Impact Analysis" }).click();
  await expect(demo.getByRole("tabpanel")).toContainText("semantic.test.ts");
  await demo.getByRole("tab", { name: "Module outline" }).click();
  await expect(demo.locator("pre")).toContainText("function input");
  await demo.getByRole("tab", { name: "Dependencies" }).click();
  await demo.getByRole("button", { name: /trace.ts .*network.ts/ }).click();
  await expect(demo.locator("pre")).toContainText("export function trace");
  await demo.getByRole("tab", { name: "Architecture" }).click();
  await expect(demo.locator(".map-node[aria-pressed=true]")).toHaveAccessibleName("trace.ts");
  const features = header.getByRole("link", { name: "Features" });
  await features.click();
  await expect(features).toHaveAttribute("aria-current", "location");
  const tabs = page.locator("#features");
  await tabs.getByRole("tab").first().focus();
  for (const content of [
    "IMPORTS",
    "network.ts",
    "Simulate a change",
    "Explore evidence",
    "impact.test.ts",
    "Route discovery",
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
  const closing = page.locator(".closing");
  await expect(closing.getByRole("link", { name: "Analyze Repository" })).toHaveAttribute(
    "href",
    "/workspace/import",
  );
  await expect(closing.getByRole("link", { name: "Open Workspace" })).toHaveAttribute(
    "href",
    "/workspace",
  );
  expect(errors).toEqual([]);
});

test("simulate a rename and inspect computed import evidence", async ({ page }) => {
  const errors = monitor(page);
  await page.goto("/#impact");
  const impact = page.locator("#impact");
  await impact.getByRole("button", { name: "Simulate Change" }).click();
  await expect(impact.locator(".new-line")).toContainText("dependencyNetwork");
  await expect(impact.locator(".evidence")).toContainText("review.tsx");
  await impact.getByRole("button", { name: "Reset" }).click();
  await expect(impact.locator(".evidence")).toHaveCount(0);
  const search = page.locator("#assistant");
  await search.scrollIntoViewIfNeeded();
  for (const name of ["trace.ts", "review.tsx", "inspect.tsx", "job.ts"]) {
    await search.getByRole("button", { name, exact: true }).click();
    for (const cite of await search.locator(".citations button").all()) {
      await cite.click();
      await expect(search.locator("pre")).toBeVisible();
      await cite.click();
      await expect(search.locator("pre")).toHaveCount(0);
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
    await map.locator('[data-id="build"]').tap();
    await expect(map.locator(".selection")).toContainText("build.ts");
    await expect(map.locator(".map-node").first()).toHaveCSS("animation-name", "none");
    await page.getByRole("button", { name: "Open navigation" }).tap();
    const sheet = page.getByRole("dialog");
    await sheet.getByRole("button", { name: "Use light theme" }).tap();
    await sheet.getByRole("link", { name: "Product preview" }).tap();
    await expect(sheet).toBeHidden();
    await expect(page.locator("#preview h2")).toBeInViewport();
    await page.getByLabel("Module").selectOption("inspect");
    await page.getByRole("tab", { name: "Module outline" }).tap();
    await expect(page.locator("#preview pre")).toContainText("jobWorker(");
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
  await page.locator("header").getByRole("link", { name: "How it works" }).click();
  await expect(page.locator("#how h2")).toBeInViewport();
  await expect(hero).toHaveAttribute("data-paused", "");
  await expect(page.locator("header")).toBeInViewport();
  await page.locator("header a[href='#top']").click();
  await expect(hero.locator("h1")).toBeInViewport();
  await expect(hero).not.toHaveAttribute("data-paused", "");
  expect(errors).toEqual([]);
});

test("footer layout, anchors, theme controls and attribution", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const footer = page.locator("footer");
  await expect(footer.getByRole("link", { name: /Rajvardhan Dewasi/ })).toHaveAttribute(
    "href",
    "https://github.com/RajvardhanDewasi",
  );
  await expect(footer.locator("a[target=_blank]:not([rel~=noopener])")).toHaveCount(0);
  await expect(page.locator("link[rel=icon]").first()).toHaveAttribute("href", /icon.svg/);
  await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute(
    "content",
    "TechGitEasy",
  );
  await page.evaluate(() => document.fonts.ready);
  for (const width of [1440, 820, 390, 320]) {
    await page.setViewportSize({ width, height: width > 900 ? 1000 : 900 });
    for (const theme of ["light", "dark"]) {
      await footer.getByRole("button", { name: "Use " + theme + " theme" }).click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      const rect = await page.locator(".closing").boundingBox();
      const bottom = await footer.boundingBox();
      await page.screenshot({
        path: "playwright-report/end-" + width + "-" + theme + ".png",
        fullPage: true,
        clip: {
          x: 0,
          y: Math.round(rect!.y + (await page.evaluate(() => scrollY))),
          width,
          height: Math.floor(rect!.height + bottom!.height),
        },
        animations: "disabled",
        style: ".marketing-bar,.landing-skip:not(:focus){visibility:hidden}",
      });
    }
  }
  await footer.getByRole("button", { name: "Use system theme" }).click();
  await expect(footer.getByRole("button", { name: "Use system theme" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  for (const id of ["how", "features", "preview", "faq", "top"]) {
    await footer.locator('a[href="#' + id + '"]').click();
    await expect(page.locator("#" + id)).toBeInViewport();
  }
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
});
test("footer opens the requested tool selector, help and closing destinations", async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [label, tool] of [
    ["Architecture Explorer", "Architecture"],
    ["Code Explorer", "Code Explorer"],
    ["Dependency Explorer", "Dependencies"],
    ["Impact Analysis", "Impact Analysis"],
    ["API Explorer", "API Explorer"],
    ["Keyboard Shortcuts", "Keyboard shortcuts"],
  ] as const) {
    await page.goto("/");
    await page.locator("footer").getByRole("link", { name: label, exact: true }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText(tool);
    if (label !== "Keyboard Shortcuts")
      await expect(dialog.getByRole("link", { name: "Import Repository" })).toHaveAttribute(
        "href",
        "/workspace/import",
      );
  }
  for (const [label, path] of [
    ["Analyze Repository", "/workspace/import"],
    ["Open Workspace", "/workspace"],
    ["Import Repository", "/workspace/import"],
  ] as const) {
    await page.goto("/");
    await page
      .locator(".closing,footer")
      .getByRole("link", { name: label, exact: true })
      .click();
    await expect(page).toHaveURL(path);
  }
});
