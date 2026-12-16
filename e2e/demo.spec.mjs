import { test, expect } from "@playwright/test";
test("checkout, edit, compare, inspect and reload", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("requestfailed", (r) =>
    errors.push(`${r.method()} ${r.url()} · ${r.failure()?.errorText}`),
  );
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(`HTTP ${r.status()} ${r.url()}`);
  });
  const button = (name) => page.getByRole("button", { name, exact: true });
  const shot = (name) =>
    page.screenshot({ path: "test-results/" + name + ".png", fullPage: true });
  await page.goto("/");
  await expect(button("Run checkout demo")).toBeEnabled();
  await shot("01-intro");
  await button("Run checkout demo").click();
  const cards = page.locator(".card");
  const counts = async (a, b) => {
    await expect(cards.first().locator("strong")).toHaveText(String(a));
    await expect(cards.last().locator("strong")).toHaveText(String(b));
  };
  await counts(1, 0);
  await expect(cards.first()).toContainText("src/cart.ts");
  await expect(page.getByLabel("Comparison summary")).toContainText(
    "B preserves 1 binding",
  );
  await expect(page.locator(".react-flow__node")).toHaveCount(4);
  await expect(page.locator(".react-flow__edge")).toHaveCount(4);
  await expect(page.getByText("2 direct · 1 indirect")).toBeVisible();
  await shot("02-comparison");
  await page.getByText("Dependency paths (3)").click();
  await expect(
    page
      .getByText("src/app.tsx → src/cart.ts → src/pricing.ts", { exact: true })
      .first(),
  ).toBeVisible();
  await shot("03-paths");
  await button("List edges").click();
  await expect(page.locator(".edgeList > div")).toHaveCount(4);
  await button("Show graph").click();
  const original = async () =>
    page.getByLabel("Original · read only").inputValue();
  await button("Simulate · pricing.ts").click();
  const before = await original();
  await button("Keep alias").click();
  await expect(page.getByLabel("Proposed source")).toHaveValue(
    /sumCart as calculateTotal/,
  );
  await shot("04-editor");
  await button("Run simulation").click();
  await expect(button("Simulate · pricing.ts")).toBeEnabled();
  await counts(1, 0);
  await button("Simulate · pricing.ts").click();
  await button("Breaking rename").click();
  await button("Run simulation").click();
  await expect(button("Simulate · pricing.ts")).toBeEnabled();
  await counts(1, 0);
  const rename = await page
    .getByLabel("Scenario A", { exact: true })
    .inputValue();
  await button("Simulate · pricing.ts").click();
  expect(await original()).toBe(before);
  await page.getByLabel("Change type").selectOption("removeExport");
  await page.getByLabel("Export", { exact: true }).selectOption("calculateTax");
  await button("Run simulation").click();
  await expect(cards.first()).toContainText("src/receipt.js");
  await button("Simulate · pricing.ts").click();
  await page.getByLabel("Change type").selectOption("deleteFile");
  await button("Run simulation").click();
  await counts(2, 0);
  await expect(page.locator(".delta")).toContainText("2 only in A");
  await page.reload();
  await counts(2, 0);
  await page.getByLabel("Scenario A", { exact: true }).selectOption(rename);
  await counts(1, 0);
  await page.getByRole("searchbox").fill("receipt");
  await button("src/receipt.js").click();
  await expect(
    page.getByText("Source and contracts · src/receipt.js"),
  ).toBeVisible();
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 820 });
    await expect
      .poll(() =>
        page.locator(".flow").evaluate((flow) => {
          const frame = flow.getBoundingClientRect();
          const nodes = [...flow.querySelectorAll(".react-flow__node")];
          return (
            nodes.some((n) => n.classList.contains("Selected")) &&
            nodes.every((n) => {
              const box = n.getBoundingClientRect();
              return (
                box.width > 0 &&
                box.left >= frame.left &&
                box.right <= frame.right &&
                box.top >= frame.top &&
                box.bottom <= frame.bottom
              );
            })
          );
        }),
      )
      .toBe(true);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  }
  await shot("05-mobile");
  const link = new URL(page.url());
  link.searchParams.delete("a");
  await page.goto(link.href);
  // Document load can precede React's project, snapshot and impact requests.
  await expect(page.getByText("2 direct · 1 indirect")).toBeVisible();
  await page.reload();
  await expect(page.getByText("2 direct · 1 indirect")).toBeVisible();
  await expect(page.getByLabel("Scenario B", { exact: true })).toHaveValue(
    link.searchParams.get("b"),
  );
  await expect(page.getByLabel("Scenario A", { exact: true })).toHaveValue("");
  await expect(cards.first()).toContainText("Select a saved change");
  expect(errors).toEqual([]);
});
