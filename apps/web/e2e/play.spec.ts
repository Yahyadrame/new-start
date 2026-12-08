import AxeBuilder from '@axe-core/playwright';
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

test('« Jouer » ouvre le jeu, « Retour aux jeux » ramène à la liste', async ({ page }) => {
  await signedIn(page);
  await page.goto('/play');
  const play = page.getByRole('button', { name: /^Jouer\s:\sVrai ou faux$/ });
  await play.click();
  await expect(page.getByText('No way')).toBeVisible();
  // La partie remonte en haut de l'écran : les réponses se voient sans faire défiler.
  const title = page.getByRole('heading', { level: 2, name: 'Vrai ou faux' });
  await expect.poll(async () => (await title.boundingBox())?.y).toBeLessThan(180);
  await expect(page.getByRole('button', { name: 'Faux', exact: true })).toBeInViewport({
    ratio: 1,
  });
  await page.getByRole('button', { name: 'Retour aux jeux' }).click();
  await expect(play).toBeFocused();
});

test('la liste passe à droite du défi sur ordinateur, dessous sur mobile', async ({ page }) => {
  await signedIn(page);
  await page.goto('/play');
  const box = async (name: string) => {
    const found = await page.getByRole('region', { name }).boundingBox();
    if (!found) throw new Error(`${name} invisible`);
    return found;
  };
  const daily = await box('Défi du jour');
  const list = await box('Les jeux');
  if ((page.viewportSize()?.width ?? 0) >= 1024)
    expect(list.x).toBeGreaterThan(daily.x + daily.width);
  else expect(list.y).toBeGreaterThan(daily.y + daily.height);
});

test('« Lire » ouvre l’épisode, « Retour à la série » ramène à la liste', async ({ page }) => {
  await signedIn(page);
  await page.goto('/play?tab=series');
  await page.getByRole('link', { name: /^Lire\s:\sL'arrivée$/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: "L'arrivée" })).toBeVisible();
  await expect(page.getByText('Hey! You must be the new roommate.')).toBeVisible();
  await page.getByRole('button', { name: 'Réplique suivante' }).click();
  await expect(page.getByText('2 sur 12')).toBeVisible();
  const speed = page.getByRole('combobox', { name: 'Vitesse' });
  await speed.selectOption('1.5');
  await expect(speed).toHaveValue('1.5');
  await page.getByRole('tab', { name: 'Décortiquer' }).click();
  await page.getByRole('button', { name: /Voir le sens/ }).click();
  await expect(page.getByText('Réponse : « Nice to meet you too »')).toBeVisible();
  await page.getByRole('button', { name: 'Suivante' }).click();
  await expect(page.getByText('2 sur 8')).toBeVisible();
  await expect(page.getByRole('button', { name: /Voir le sens/ })).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
  await page.getByRole('tab', { name: 'Répéter' }).click();
  await expect(page.getByRole('button', { name: 'Écouter le modèle' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Parler' })).toBeVisible();
  await page.getByRole('button', { name: 'Suivante' }).click();
  await expect(page.getByText('2 sur 12')).toBeVisible();
  const repeat = await new AxeBuilder({ page }).analyze();
  expect(
    repeat.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical'),
  ).toEqual([]);
  await page.getByRole('tab', { name: 'Jouer' }).click();
  await page.getByLabel('Ta réponse en anglais').fill('My name Awa');
  await page.getByRole('button', { name: 'Envoyer' }).click();
  await expect(page.getByText('Where are you from?')).toBeVisible();
  await expect(page.getByText('1 sur 4')).toBeVisible();
  const scene = await new AxeBuilder({ page }).analyze();
  expect(scene.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual(
    [],
  );
  await page.getByRole('link', { name: 'Retour à la série' }).click();
  await expect(page.getByRole('tab', { name: 'Série' })).toHaveAttribute('aria-selected', 'true');
});

test('la série ferme les épisodes suivants et « J’ai terminé » confirme', async ({ page }) => {
  await signedIn(page);
  await page.goto('/play?tab=series');
  await expect(page.getByRole('button', { name: /^Fermé/ })).toHaveCount(6);
  await page.getByRole('link', { name: /^Lire\s:\sL'arrivée$/ }).click();
  const finish = page.getByRole('button', { name: "J'ai terminé" });
  await expect(finish).toHaveCount(0);
  await page.getByRole('tab', { name: 'Libre' }).click();
  for (const turn of [1, 2, 3]) {
    await page.getByLabel('Ta réponse en anglais').fill('I am from Dakar');
    await page.getByRole('button', { name: 'Envoyer' }).click();
    await expect(page.getByText(`${turn} sur 3`)).toBeVisible();
  }
  await finish.click();
  await expect(page.getByRole('status').filter({ hasText: 'demain' })).toBeVisible();
});
