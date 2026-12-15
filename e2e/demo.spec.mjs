import { test, expect } from '@playwright/test';
test('checkout, edit, compare, inspect and reload', async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error')
        errors.push(m.text()); });
    page.on('requestfailed', r => errors.push(r.url()));
    page.on('response', r => { if (r.status() >= 400)
        errors.push(r.url()); });
    await page.goto('http://127.0.0.1:3000');
    await page.getByRole('button', { name: 'Run checkout demo' }).click();
    const cards = page.locator('.card');
    await expect(cards.first().locator('strong')).toHaveText('1', { timeout: 30000 });
    await expect(cards.last().locator('strong')).toHaveText('0');
    await expect(cards.first()).toContainText('src/cart.ts');
    await page.getByText('Dependency paths (3)').click();
    await expect(page.getByText('src/app.tsx → src/cart.ts → src/pricing.ts', { exact: true }).first()).toBeVisible();
    await page.getByRole('button', { name: 'Simulate · pricing.ts' }).click();
    await page.getByLabel('Change type').selectOption('deleteFile');
    await page.getByRole('button', { name: 'Run simulation' }).click();
    await expect(cards.first().locator('strong')).toHaveText('2');
    await page.reload();
    await expect(cards.first().locator('strong')).toHaveText('2');
    await page.getByRole('searchbox').fill('receipt');
    await page.getByRole('button', { name: 'src/receipt.js', exact: true }).click();
    await expect(page.getByText('Source and contracts · src/receipt.js')).toBeVisible();
    await page.screenshot({ path: 'test-results/checkout.png', fullPage: true });
    expect(errors).toEqual([]);
});
