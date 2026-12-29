import { test, expect } from "@playwright/test";
import { archive, fixture } from "../archive";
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
    source: "PUBLIC_GITHUB",
    githubUrl: "https://github.com/octocat/hello-world",
    defaultBranch: "main",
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
  await page.getByRole("link", { name: "Code Editor", exact: true }).click();
  await expect(page.getByLabel("Font size")).toHaveValue("20");
  await page.getByRole("link", { name: "Account", exact: true }).click();
  await page.getByRole("button", { name: "Delete account", exact: true }).click();
  await expect(page.getByRole("alertdialog")).toContainText("Permanently");
  await page.keyboard.press("Escape");
  await page.route("**/api/usage", (route) =>
    route.fulfill({ json: { enabled: true, remainingDay: 3, remainingMinute: 1 } }),
  );
  await page.getByRole("link", { name: "AI & Privacy" }).click();
  await expect(page.getByText(/3 today/)).toBeVisible();
  await page.getByRole("link", { name: "Account", exact: true }).click();
  await page.getByText("Manage cloud metadata").click();
  await expect(page.getByText("Cloud study", { exact: false }).first()).toBeVisible();
  await expect(page.getByText("Open repository", { exact: true })).toHaveCount(0);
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
    await page.goto("/workspace/import");
    await page.getByText("Upload ZIP", { exact: true }).click();
    await page.getByLabel("Select archive").setInputFiles({
      name: name + ".zip",
      mimeType: "application/zip",
      buffer: await archive(fixture),
    });
    await page.getByRole("button", { name: "Import ZIP" }).click();
    await page.getByText("Save local repository").click();
    await expect(page.getByText("Open existing repository")).toBeVisible();
    await page.goto("/workspace/repositories");
    await expect(page.getByRole("heading", { name: new RegExp(name) })).toBeVisible();
  }
  await save("Guest copy");
  loggedIn = true;
  await save("Account copy");
  await expect(page.getByText(/Guest copy/)).toHaveCount(0);
  await page.goto("/workspace/settings#account");
  await page.locator("main").getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Guest copy/ })).toBeVisible();
  await expect(page.getByText(/Account copy/)).toHaveCount(0);
});
