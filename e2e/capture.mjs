import { chromium, expect } from "@playwright/test";
import { copyFile, readFile, writeFile } from "node:fs/promises";
import config from "../playwright.config.mjs";

// Run after the checkout browser test. Import a fresh public snapshot to avoid
// showing unrelated project names or previous proposal labels in the capture.
const { channel, viewport, launchOptions } = config.use;
const browser = await chromium.launch({ channel, ...launchOptions });
try {
  const page = await browser.newPage({ viewport });
  page.setDefaultTimeout(45000);
  await page.goto("http://127.0.0.1:3000/");
  await expect(page.getByText("MongoDB · Local")).toBeVisible();
  const name = "sindresorhus/array-move";
  await page
    .getByLabel("Public repository URL")
    .fill("https://github.com/" + name);
  const imported = page.waitForResponse(
    (r) =>
      r.request().method() === "POST" && r.url().endsWith("/api/v1/projects"),
  );
  await page.getByRole("button", { name: "Import GitHub repo" }).click();
  expect((await imported).status(), "Public import failed").toBe(201);
  await expect(page.locator(".repo h2")).toHaveText(name);
  const revision = await page.locator(".repo code").getAttribute("title");
  expect(revision).toMatch(/^[0-9a-f]{40}$/);
  await page.getByRole("button", { name: "index.js", exact: true }).click();
  await page.getByRole("button", { name: "Simulate · index.js" }).click();
  await page.getByLabel("Change type").selectOption("removeExport");
  await page
    .getByLabel("Export", { exact: true })
    .selectOption("arrayMoveImmutable");
  await page.getByLabel("Scenario name").fill("Remove arrayMoveImmutable");
  await page.getByRole("button", { name: "Run simulation" }).click();
  const card = page.locator(".card").first();
  await expect(
    card.locator(".finding").filter({ hasText: "arrayMoveImmutable" }).first(),
  ).toBeVisible();
  await expect(page.locator(".react-flow__node.Selected")).toHaveCount(1);
  await expect(page.getByRole("alert")).toHaveCount(0);
  await page.screenshot({ path: "test-results/github.png", fullPage: true });
  console.log("Captured", name, revision);
} finally {
  await browser.close();
}

const marker = "<!-- github-screenshot -->";
const image =
  "![Removing arrayMoveImmutable in the public repository](docs/screenshots/github.png)";
const readme = await readFile("README.md", "utf8");
if (!readme.includes(marker) && !readme.includes(image))
  throw new Error("Check the screenshot location in README.md.");
for (const [capture, name] of [
  ["01-intro", "landing"],
  ["02-comparison", "comparison"],
  ["03-paths", "dependencies"],
  ["04-editor", "editor"],
  ["github", "github"],
]) {
  await copyFile(
    "test-results/" + capture + ".png",
    "docs/screenshots/" + name + ".png",
  );
}
if (readme.includes(marker))
  await writeFile("README.md", readme.replace(marker, image));
