import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { signedIn } from './mock-api';

test('le menu « ⋮ » change le fond au clavier et laisse la page utilisable', async ({
  page,
}, info) => {
  await signedIn(page);
  await page.goto('/chats/jade');
  const menu = page.getByRole('button', { name: 'Menu de la conversation' });
  const box = await menu.boundingBox();
  expect(box?.width).toBeGreaterThanOrEqual(44);
  expect(box?.height).toBeGreaterThanOrEqual(44);

  await menu.focus();
  await page.keyboard.press('Enter');
  const item = page.getByRole('menuitem', { name: 'Fond de la conversation' });
  await expect(item).toBeFocused();
  await page.keyboard.press('Enter');

  const dialog = page.getByRole('dialog', { name: 'Fond de la conversation' });
  await expect(dialog).toBeVisible();
  const saved = page.waitForRequest((r) => r.url().endsWith('/api/me') && r.method() === 'PATCH');
  await dialog.getByRole('button', { name: 'Ondes' }).click();
  expect((await saved).postDataJSON()).toEqual({ chatBackground: 'WAVES' });
  await expect(page.locator('svg[aria-hidden] pattern').first()).toBeAttached();
  await page.screenshot({ path: info.outputPath('fond-conversation.png') });
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(menu).toBeFocused();
  // Une fenêtre ouverte depuis un menu peut laisser la page bloquée : on clique pour le vérifier.
  await page.getByRole('textbox').first().click({ timeout: 2000 });
  await expect(page.getByRole('textbox').first()).toBeFocused();
});
