import { test, expect } from './helpers';

test.describe('Language and theme toggles', () => {
  test('switching language re-renders the UI (EN ↔ ES)', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();

    // Switch to Spanish from the navbar language segment.
    await page.locator('.lang-seg').getByRole('button', { name: 'Español' }).click();
    await expect(page.getByRole('heading', { name: 'Panel' })).toBeVisible();
    await expect(page.locator('nav.nav').getByRole('link', { name: 'Productos', exact: true })).toBeVisible();

    // And back to English.
    await page.locator('.lang-seg').getByRole('button', { name: 'English' }).click();
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  });

  test('switching theme updates the document theme attribute', async ({ page }) => {
    await page.goto('/');
    const html = page.locator('html');

    await page.locator('.theme-seg').getByRole('button', { name: 'Dark theme' }).click();
    await expect(html).toHaveAttribute('data-theme', 'dark');

    await page.locator('.theme-seg').getByRole('button', { name: 'Light theme' }).click();
    await expect(html).toHaveAttribute('data-theme', 'light');
  });
});
