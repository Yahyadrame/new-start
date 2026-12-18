import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import fr from '../src/shared/i18n/fr.json' with { type: 'json' };
import { signedIn } from './mock-api';

/** Aucune violation grave ou critique, comme l'exige docs/12-qualite-tests.md. */
async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  const grave = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(
    grave.map(
      (v) =>
        `${v.id} : ${v.help} → ${v.nodes.map((n) => n.target.join(' ') + ' ' + (n.any[0]?.message ?? '') + ' ' + n.html.slice(0, 120)).join(' ; ')}`,
    ),
  ).toEqual([]);
}

for (const [path, heading] of [
  ['/chats', 'Discussions'],
  ['/statuses', 'Statuts'],
  ['/admin', 'Tableau de bord'],
  ['/admin/stats', 'Statistiques'],
  ['/admin/users', 'Inscrits'],
  ['/admin/agents', 'Contacts IA'],
  ['/admin/content', 'Contenus'],
  ['/admin/revenue', 'Revenus'],
  ['/admin/log', 'Journal'],
  ['/admin/settings', 'Réglages'],
  ['/admin/statuses', 'Statuts'],
  ['/admin/announcements', 'Annonces'],
  ['/explore', 'Explorer'],
  ['/progress', "Aujourd'hui"],
  ['/play', 'Jouer'],
  ['/chats/jade', 'Conversation'],
  ['/play?tab=series', 'Série'],
  ['/series/s1e01', "L'arrivée"],
  ['/plans', 'Abonnement'],
  ['/terms', "Conditions d'utilisation"],
  ['/privacy', 'Politique de confidentialité'],
  ['/notifications', 'Notifications'],
  ['/profile', 'Profil'],
  ['/profile/account', 'Mon compte'],
  ['/profile/learning', 'Apprentissage'],
  ['/profile/level', 'Touche la bonne image'],
  ['/profile/notifications', 'Notifications et rappels'],
] as const) {
  test(`l'écran ${heading} (${path}) est accessible`, async ({ page }) => {
    await signedIn(page, path.startsWith('/admin') ? 'ADMIN' : 'USER');
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expectAccessible(page);
  });
}

test('un statut en plein écran est accessible', async ({ page }) => {
  await signedIn(page);
  await page.goto('/statuses');
  await page.getByRole('button', { name: /Jade/ }).click();
  await expect(page.getByRole('dialog', { name: 'Jade' })).toBeVisible();
  await expectAccessible(page);
});

test("l'écran Code de l'inscription est accessible", async ({ page }) => {
  await page.addInitScript(() =>
    sessionStorage.setItem(
      'ns_pending_signup',
      JSON.stringify({
        firstName: 'Awa',
        phone: '+221771234567',
        goal: 'TRAVEL',
        goals: ['TRAVEL'],
        interests: [],
        birthYear: 2000,
        acceptTerms: true,
        smsOptIn: false,
        voiceConsent: false,
        email: 'awa@example.test',
      }),
    ),
  );
  await page.goto('/signup/code');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expectAccessible(page);
});

/** Répond n'importe quoi aux 8 questions du quiz, pour arriver chez Jade. */
async function passQuiz(page: Page) {
  const check = page.getByRole('button', { name: 'Vérifier' });
  for (let i = 0; i < 8; i++) {
    await expect(check).toBeVisible();
    const words = page.getByRole('group', { name: fr.quiz.wordsLabel }).getByRole('button');
    if (await words.count()) while (await words.count()) await words.first().click();
    else await page.locator('[data-choice]').first().click();
    await check.click();
    await page.getByRole('button', { name: 'Continuer' }).click();
  }
}

test('le test de niveau est accessible', async ({ page }) => {
  await signedIn(page);
  await page.goto('/onboarding/level');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expectAccessible(page);
  await passQuiz(page);
  await expect(page.getByRole('textbox')).toBeVisible();
  await expectAccessible(page);
});

test('le résultat du test de niveau est accessible', async ({ page }) => {
  await signedIn(page);
  await page.route('**/api/onboarding/level-test/answer', (r) =>
    r.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        done: true,
        level: 'B1',
        justification: 'Tu te fais comprendre sans effort sur des sujets familiers.',
        strengths: ['Vocabulaire du quotidien', 'Phrases simples justes', 'Bonne prise de parole'],
        weaknesses: ['Temps du passé', 'Prépositions', 'Phrases plus longues'],
      }),
    }),
  );
  await page.goto('/onboarding/level');
  await passQuiz(page);
  await page.getByRole('textbox').fill('I live in Dakar and I like football.');
  await page.getByRole('button', { name: 'Envoyer' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'B1' })).toBeVisible();
  await expectAccessible(page);
});
