import { expect, test } from '@playwright/test';
import { signedIn } from './mock-api';

for (const [old, tab] of [
  ['/games', 'Jeux'],
  ['/series', 'Série'],
] as const) {
  test(`${old} mène à « Jouer », onglet ${tab}`, async ({ page }) => {
    await signedIn(page);
    await page.goto(old);
    await expect(page).toHaveURL(/\/play/);
    await expect(page.getByRole('heading', { level: 1, name: 'Jouer' })).toBeVisible();
    await expect(page.getByRole('tab', { name: tab, exact: true })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });
}
