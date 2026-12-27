import { test as base, expect, Page } from '@playwright/test';

/**
 * Shared test fixture. Forces the UI language to English before the app boots,
 * so assertions on visible text are deterministic regardless of the CI runner's
 * locale (the app otherwise auto-selects a language from navigator.language).
 */
export const test = base.extend({
  page: async ({ page }, use) => {
    await page.addInitScript(() => {
      try {
        localStorage.setItem('orderflow.lang', 'en');
      } catch {
        /* ignore storage errors */
      }
    });
    await use(page);
  },
});

export { expect };

type Role = 'demo' | 'viewer';

/** Logs in through the UI using the one-click demo/viewer buttons on /login. */
export async function loginAs(page: Page, role: Role): Promise<void> {
  await page.goto('/login');
  const label = role === 'demo' ? 'Use demo (Admin)' : 'Use viewer';
  await page.getByRole('button', { name: label }).click();
  // On success the app redirects to the dashboard and shows the username in the navbar.
  await expect(page.locator('.who')).toHaveText(role);
}
