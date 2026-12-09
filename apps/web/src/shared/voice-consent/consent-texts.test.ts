import { describe, expect, it } from 'vitest';
import fr from '../i18n/fr.json';

// Un seul oui vaut pour les trois usages : chaque fenêtre doit donc les annoncer tous.
describe('texte de l’accord vocal', () => {
  const screens = [fr.level.voice.consent, fr.conversation.voiceConsent, fr.series.repeat.consent];

  it('est le même sur le test de niveau, la discussion et la série', () => {
    expect(new Set(screens.map((s) => `${s.title}\n${s.body}`)).size).toBe(1);
  });

  it('dit ce qui est gardé et ce qui ne l’est pas', () => {
    const { body } = fr.conversation.voiceConsent;
    expect(body).toContain("n'est pas gardé");
    expect(body).toContain('30 jours');
  });
});
