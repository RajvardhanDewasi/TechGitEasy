import { test, expect } from "@playwright/test";
import { demoHref } from "../../src/features/workspace/routes";
import { defaults } from "../../src/features/workspace/options";
test("guest login fallback, public health and private resources without settings", async ({
  page,
  request,
}) => {
  const health = await request.get("/api/health");
  expect(await health.json()).toEqual({ status: "ok" });
  const state = await request.get("/api/session");
  test.skip((await state.json()).state !== "unavailable", "Installation has a provider");
  for (const path of ["auth/providers", "profile", "repositories", "usage"]) {
    const r = await request.get("/api/" + path);
    expect(r.status()).toBe(503);
    expect(r.headers()["cache-control"]).toContain("no-store");
    expect(await r.json()).toEqual({ error: { code: "AUTH_UNAVAILABLE" } });
  }
  await page.setViewportSize({ width: 360, height: 760 });
  await page.goto("/login");
  await expect(page.getByText(/sign-in is unavailable/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Continue with GitHub" })).toBeDisabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    360,
  );
  await page.getByText("Continue as Guest").click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
});
test("explicit local copy, reload, A and B inspection, rename, report and separate cleanup", async ({
  page,
}) => {
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const confirm = async (name: string) => {
    await button(name).click();
    await page.getByRole("alertdialog").getByRole("button", { name, exact: true }).click();
  };
  const sent: string[] = [];
  page.on("request", (req) => {
    if (req.url().includes("local-sentinel") || req.postData()?.includes("local-sentinel"))
      sent.push(req.method());
  });
  await page.goto("/workspace/repositories");
  await button("Save local copy").click();
  await page.getByLabel("Repository label").fill("local-sentinel");
  await button("Save in this browser").click();
  await expect(page.getByText("Local repository", { exact: true })).toBeVisible();
  await page.reload();
  await page.getByLabel("Repository type").selectOption("Local");
  await expect(page.getByRole("heading", { name: /local-sentinel/ })).toBeVisible();
  for (const rev of ["A", "B"]) {
    await button("Open " + rev).click();
    await expect(page.getByLabel("Saved file")).toBeVisible();
    await expect(page.getByText("Explore bundled demo")).toBeVisible();
    await page.keyboard.press("Escape");
  }
  await button("Rename").click();
  await page.getByLabel("Repository label").fill("Study copy");
  await button("Save label").click();
  await expect(page.getByText(/Study copy/)).toBeVisible();
  await page.goto("/workspace");
  await expect(page.getByText(/Study copy/)).toBeVisible();
  await page.goto(demoHref("reports"));
  await button("Generate report").click();
  await button("Save report to local copy").click();
  await expect(page.getByText(/Download from Settings/)).toBeVisible();
  await page.goto("/workspace/settings");
  await expect(page.getByText(/2 saved snapshots · 1 saved report/)).toBeVisible();
  await confirm("Clear cached analysis");
  await expect(button("Clear cached analysis")).toHaveCount(0);
  await confirm("Clear local reports");
  await expect(page.getByText(/2 saved snapshots · 0 saved reports/)).toBeVisible();
  await button("Delete local repository").click();
  await button("Cancel").click();
  await expect(page.getByText("Study copy", { exact: false })).toBeVisible();
  await confirm("Clear local workspace");
  await expect(page.getByText(/0 saved snapshots/)).toBeVisible();
  await page.goto("/workspace/repositories");
  await expect(button("PaperTrade actions")).toBeVisible();
  expect(sent).toEqual([]);
});
test("mocked session shows GitHub profile, explicit preference sync, cloud-only summary and expiry", async ({
  page,
}) => {
  let expired = false;
  const user = {
    id: "person",
    login: "example",
    name: "Test Person",
    email: null,
    image: null,
    createdAt: new Date().toISOString(),
  };
  const identity = {
    state: "authenticated",
    user,
    fresh: true,
    expires: new Date(Date.now() + 600000).toISOString(),
  };
  await page.route("**/api/session", (route) =>
    route.fulfill({ json: expired ? { state: "expired" } : identity }),
  );
  await page.route("**/api/profile", (route) =>
    route.fulfill({
      json: {
        ...identity,
        preferences: { ...defaults, appearance: "light", size: "20", collapsed: false },
      },
    }),
  );
  await page.route("**/api/profile/preferences", (route) => {
    expect(route.request().postDataJSON()).toEqual({
      ...defaults,
      appearance: "dark",
      collapsed: false,
    });
    return route.fulfill({ json: { ok: true } });
  });
  const sample = {
    id: "repo",
    name: "Cloud study",
    source: "SAMPLE",
    lastOpenedAt: null,
    snapshots: [
      {
        hash: "a".repeat(64),
        analysisVersion: "fixture-1",
        revision: "A",
        fileCount: 2,
        functionCount: 1,
        dependencyCount: 1,
        summary: { symbolCount: 2 },
      },
    ],
  };
  await page.route("**/api/repositories", (route) =>
    route.fulfill({ json: { items: [sample] } }),
  );
  await page.route("**/api/repositories/repo", (route) => route.fulfill({ json: sample }));
  await page.goto("/workspace/settings");
  await expect(page.getByText(/@example/)).toBeVisible();
  await page.getByText("Save preferences to account").click();
  await expect(page.getByText(/Preferences saved to/)).toBeVisible();
  await page.getByText("Restore account preferences").click();
  await expect(page.getByLabel("Font size")).toHaveValue("20");
  await page.getByText("Manage cloud metadata").click();
  await expect(page.getByText("Cloud metadata only")).toBeVisible();
  await page.getByRole("button", { name: "Open A", exact: true }).click();
  await expect(page.getByText(/Cloud metadata contains no source/)).toBeVisible();
  expired = true;
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(page.getByText(/Cloud study/)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Guest Mode menu" })).toBeVisible();
  await page.getByRole("link", { name: "Settings", exact: true }).click();
  await expect(page.getByText(/session has expired/)).toBeVisible();
  await expect(page.getByText(/@example/)).toHaveCount(0);
});
test("mocked sign-out returns to guest data and hides the account copy", async ({ page }) => {
  let loggedIn = false;
  const identity = {
    state: "authenticated",
    fresh: true,
    expires: new Date(Date.now() + 600000).toISOString(),
    user: {
      id: "one",
      name: "Account One",
      login: "account-one",
      image: null,
      email: null,
      createdAt: new Date().toISOString(),
    },
  };
  await page.route("**/api/session", (route) =>
    route.fulfill({ json: loggedIn ? identity : { state: "guest" } }),
  );
  await page.route("**/api/auth/csrf", (route) =>
    route.fulfill({ json: { csrfToken: "test-only" } }),
  );
  await page.route("**/api/auth/signout", (route) => {
    loggedIn = false;
    return route.fulfill({ json: { url: "/workspace" } });
  });
  await page.route("**/api/repositories", (route) => route.fulfill({ json: { items: [] } }));
  async function save(name: string) {
    await page.goto("/workspace/repositories");
    await page.getByText("Save local copy", { exact: true }).click();
    await page.getByLabel("Repository label").fill(name);
    await page.getByText("Save in this browser").click();
    await expect(page.getByRole("heading", { name: new RegExp(name) })).toBeVisible();
  }
  await save("Guest copy");
  loggedIn = true;
  await save("Account copy");
  await expect(page.getByText(/Guest copy/)).toHaveCount(0);
  await page.getByRole("button", { name: "Account One menu" }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Guest copy/ })).toBeVisible();
  await expect(page.getByText(/Account copy/)).toHaveCount(0);
});
