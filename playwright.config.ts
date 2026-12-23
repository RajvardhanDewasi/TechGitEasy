import { defineConfig } from "@playwright/test";

const production = process.env.E2E_PRODUCTION === "1";
const preview = !production && process.env.E2E_PREVIEW === "1";
const port = production ? 3211 : preview ? 3000 : 3210;
const baseURL = `http://127.0.0.1:${port}`;
export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 60000,
  workers: 1,
  use: { baseURL, channel: process.env.PLAYWRIGHT_CHANNEL },
  webServer: {
    command: `npm run ${production ? "start" : "dev"} -- --hostname 127.0.0.1 --port ${port}`,
    url: baseURL,
    timeout: 120000,
    reuseExistingServer: preview,
  },
});
