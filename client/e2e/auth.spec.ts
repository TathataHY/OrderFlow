import { test, expect, loginAs } from './helpers';

test.describe('Authentication & role-based UI', () => {
  test('admin (demo) can log in and sees write controls', async ({ page }) => {
    await loginAs(page, 'demo');

    // Navbar reflects the signed-in admin.
    await expect(page.locator('.who')).toHaveText('demo');
    await expect(page.getByRole('button', { name: 'Logout' })).toBeVisible();

    // Admin sees the "add product" control on the Products page.
    await page.locator('nav.nav').getByRole('link', { name: 'Products', exact: true }).click();
    await expect(page.getByRole('button', { name: '+ Add product' })).toBeVisible();
  });

  test('viewer logs in read-only: no write controls', async ({ page }) => {
    await loginAs(page, 'viewer');
    await expect(page.locator('.who')).toHaveText('viewer');

    await page.locator('nav.nav').getByRole('link', { name: 'Products', exact: true }).click();

    // The write control is hidden, and a read-only notice is shown instead.
    await expect(page.getByRole('button', { name: '+ Add product' })).toHaveCount(0);
    await expect(page.locator('.demo-note')).toContainText('read-only');
  });

  test('logout returns to an anonymous session', async ({ page }) => {
    await loginAs(page, 'demo');
    await page.getByRole('button', { name: 'Logout' }).click();

    // The login entry point is back in the navbar.
    await expect(page.locator('nav.nav').getByRole('link', { name: 'Login' })).toBeVisible();
    await expect(page.locator('.who')).toHaveCount(0);
  });
});
