import { expect, test } from '@playwright/test';
import { signedIn } from './mock-api';

test('un administrateur arrive dans la console et peut voir l’application', async ({ page }) => {
  await signedIn(page, 'ADMIN');
  await page.goto('/chats');
  await expect(page).toHaveURL(/\/admin$/);

  await expect(page.getByRole('heading', { name: 'Tableau de bord' })).toBeVisible();
  const menu = page.getByRole('button', { name: 'Ouvrir le menu' });
  if (await menu.isVisible()) await menu.click();
  await page.getByRole('link', { name: 'Voir l’application' }).click();
  await expect(page).toHaveURL(/\/chats$/);
  await expect(page.getByRole('searchbox')).toBeVisible();
});
