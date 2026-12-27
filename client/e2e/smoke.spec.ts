import { test, expect } from './helpers';

test.describe('Smoke — app loads and navigates', () => {
  test('dashboard loads with KPI tiles', async ({ page }) => {
    await page.goto('/');

    // Brand is always in the navbar.
    await expect(page.getByRole('link', { name: 'OrderFlow' })).toBeVisible();

    // Page header + KPI tiles render (seeded data available from the API).
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
    await expect(page.locator('.stat-label', { hasText: 'Products' })).toBeVisible();
    await expect(page.locator('.stat-label', { hasText: 'Orders' })).toBeVisible();
    await expect(page.locator('.stat-label', { hasText: 'Revenue' })).toBeVisible();
  });

  test('navbar routes to every section', async ({ page }) => {
    await page.goto('/');
    const navbar = page.locator('nav.nav');

    const sections: { link: string; url: RegExp; heading: string }[] = [
      { link: 'Products', url: /\/products$/, heading: 'Products' },
      { link: 'Orders', url: /\/orders$/, heading: 'Orders' },
      { link: 'Customers', url: /\/customers$/, heading: 'Customers' },
      { link: 'Shipments', url: /\/shipments$/, heading: 'Shipments' },
      { link: 'Carriers', url: /\/carriers$/, heading: 'Carriers' },
    ];

    for (const s of sections) {
      await navbar.getByRole('link', { name: s.link, exact: true }).click();
      await expect(page).toHaveURL(s.url);
      await expect(page.getByRole('heading', { name: s.heading, exact: true })).toBeVisible();
    }
  });

  test('logistics module is visually grouped in the navbar', async ({ page }) => {
    await page.goto('/');
    // The partner-module tag sits beside the logistics links.
    await expect(page.locator('.group.logistics .group-tag')).toContainText('Logistics');
    await expect(page.locator('.group.logistics').getByRole('link', { name: 'Shipments' })).toBeVisible();
    await expect(page.locator('.group.logistics').getByRole('link', { name: 'Carriers' })).toBeVisible();
  });
});
