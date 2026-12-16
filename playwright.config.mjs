import { defineConfig, chromium } from "@playwright/test";
import { existsSync } from "node:fs";

const baseURL = "http://127.0.0.1:3199";
const systemChrome =
  !existsSync(chromium.executablePath()) &&
  existsSync("/usr/bin/google-chrome");
export default defineConfig({
  testDir: "e2e",
  timeout: 90000,
  expect: { timeout: 15000 },
  use: {
    baseURL,
    viewport: { width: 1366, height: 900 },
    channel: systemChrome ? "chrome" : "chromium",
    launchOptions: { chromiumSandbox: true },
  },
  webServer: {
    command: "PORT=3199 npm run demo",
    url: baseURL + "/api/v1/projects",
    timeout: 18000,
    reuseExistingServer: false,
  },
});
