import { test, expect, loginAs } from './helpers';

test.describe('Order creation flow', () => {
  test('admin creates an order and it appears in the recent list', async ({ page }) => {
    await loginAs(page, 'demo');
    await page.locator('nav.nav').getByRole('link', { name: 'Orders', exact: true }).click();
    await expect(page).toHaveURL(/\/orders$/);

    // Scope to the "New order" card (the page also has a "Recent orders" card).
    const newOrder = page.locator('section.card', {
      has: page.getByRole('heading', { name: 'New order' }),
    });

    // Products load from the API, then add one unit of the first product.
    const firstRow = newOrder.locator('tbody tr').first();
    await expect(firstRow).toBeVisible();
    await firstRow.getByRole('button', { name: '+' }).click();
    await expect(firstRow.locator('.step-val')).toHaveText('1');

    // A unique walk-in customer name so the assertion is unambiguous across runs.
    const customer = `E2E Buyer ${Date.now()}`;
    await newOrder.getByPlaceholder('Customer name').fill(customer);

    const createBtn = newOrder.getByRole('button', { name: 'Create order' });
    await expect(createBtn).toBeEnabled();
    await createBtn.click();

    // The new order shows up in the "Recent orders" list with its total.
    const created = page.locator('.order', { hasText: customer });
    await expect(created).toBeVisible();
    await expect(created).toContainText('Total');
  });
});
