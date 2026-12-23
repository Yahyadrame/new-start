// @vitest-environment jsdom
import type { Episode, SceneReply } from '@newstart/shared';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';
import { LevelAnswerError } from '../../shared/speech/transcribe';
import { EPISODES } from './episodes';
import { Scene } from './scene';
import { SceneError } from './scene-api';

// Seule l'ouverture de « Jouer » est enregistrée.
vi.mock('./audio-manifest.json', () => ({
  default: { "Hey! So, tell me about you. What's your name?": '/audio/ouverture.mp3' },
}));
const api = vi.hoisted(() => ({
  getVoiceConsent: vi.fn(),
  setVoiceConsent: vi.fn(),
  transcribeAnswer: vi.fn(),
  sendScene: vi.fn(),
  translateScene: vi.fn(),
  ensureSession: vi.fn(),
}));
vi.mock('../../shared/voice-consent/voice-consent-api', () => api);
vi.mock('../../shared/speech/transcribe', async (orig) => ({
  ...(await orig<typeof import('../../shared/speech/transcribe')>()),
  transcribeAnswer: api.transcribeAnswer,
}));
vi.mock('../../shared/auth/session', () => ({ ensureSession: api.ensureSession }));
vi.mock('./scene-api', async (orig) => ({
  ...(await orig<typeof import('./scene-api')>()),
  sendScene: api.sendScene,
  translateScene: api.translateScene,
}));

const t = fr.series.scene;
const episode = EPISODES[0] as Episode;
const getUserMedia = vi.fn();
class Recorder {
  state = 'inactive';
  mimeType = 'audio/webm';
  ondataavailable: ((e: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;
  constructor(readonly stream: unknown) {}
  start() {
    this.state = 'recording';
  }
  stop() {
    this.state = 'inactive';
    this.ondataavailable?.({ data: new Blob(['x']) });
    this.onstop?.();
  }
}

const reply = (n: number, more: Partial<SceneReply> = {}): SceneReply => ({
  speaker: 'jade',
  reply: `Answer ${n}`,
  fix: null,
  ...more,
});
const onDone = vi.fn();
const onBlocked = vi.fn();
const onNext = vi.fn();
const show = (step: 'act' | 'free' = 'act') =>
  render(
    <Scene
      episode={episode}
      step={step}
      name="Awa"
      onDone={onDone}
      onBlocked={onBlocked}
      onNext={onNext}
    />,
  );
const field = () => screen.getByLabelText(t.label) as HTMLInputElement;
const type = (value: string) => fireEvent.change(field(), { target: { value } });
const button = (name: string) => screen.getByRole('button', { name }) as HTMLButtonElement;
const press = (name: string) => fireEvent.click(button(name));
const position = (n: number, total = 4) =>
  screen.getByText(
    fr.series.player.position.replace('{n}', String(n)).replace('{total}', String(total)),
  );
const say = async (text: string, n: number) => {
  api.sendScene.mockResolvedValueOnce(reply(n));
  type(text);
  press(t.send);
  await screen.findByText(`Answer ${n}`);
};

beforeEach(() => {
  api.ensureSession.mockResolvedValue({ accessToken: 'jeton' });
  api.getVoiceConsent.mockResolvedValue(true);
  getUserMedia.mockResolvedValue({ getTracks: () => [{ stop: vi.fn() }] });
  vi.stubGlobal('MediaRecorder', Recorder);
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

describe('Scene', () => {
  it('« En anglais » remplace le texte français par sa version anglaise, à relire', async () => {
    api.translateScene.mockResolvedValue('My name is Awa.');
    show();
    expect(button(t.help).disabled).toBe(true);
    type('Je m’appelle Awa');
    press(t.help);
    await waitFor(() => expect(field().value).toBe('My name is Awa.'));
    expect(api.translateScene).toHaveBeenCalledWith('jeton', episode.id, {
      text: 'Je m’appelle Awa',
      to: 'en',
    });
    expect(api.sendScene).not.toHaveBeenCalled();
  });

  it('garde le texte et le dit quand l’aide ne marche pas', async () => {
    api.translateScene.mockRejectedValue(new SceneError(503));
    show();
    type('Bonjour');
    press(t.help);
    expect((await screen.findByRole('alert')).textContent).toBe(t.helpError);
    expect(field().value).toBe('Bonjour');
  });

  it('traduit une réplique du personnage, une seule fois, et la masque', async () => {
    api.translateScene.mockResolvedValue('Salut, comment tu t’appelles ?');
    show();
    // Une seule phrase du personnage pour l'instant : un seul bouton.
    press(t.translate);
    expect(await screen.findByText('Salut, comment tu t’appelles ?')).toBeTruthy();
    expect(api.translateScene).toHaveBeenCalledWith('jeton', episode.id, {
      text: episode.roleplay.opening,
      to: 'fr',
    });
    press(t.hideTranslation);
    expect(screen.queryByText('Salut, comment tu t’appelles ?')).toBeNull();
    press(t.translate);
    expect(screen.getByText('Salut, comment tu t’appelles ?')).toBeTruthy();
    expect(api.translateScene).toHaveBeenCalledTimes(1);
  });

  it('dit que la traduction ne marche pas, sans bloquer la scène', async () => {
    api.translateScene.mockRejectedValue(new SceneError(503));
    show();
    press(t.translate);
    expect((await screen.findByRole('alert')).textContent).toBe(t.translateError);
    expect(button(t.translate)).toBeTruthy();
    expect(field().readOnly).toBe(false);
  });

  it('ne propose pas de traduire les phrases de soutien', async () => {
    api.sendScene.mockResolvedValueOnce(reply(1, { support: true }));
    show();
    type('Hello');
    press(t.send);
    await screen.findByText('Answer 1');
    expect(screen.getAllByRole('button', { name: t.translate })).toHaveLength(1);
  });

  it('montre la consigne, l’ouverture et le compteur', () => {
    show();
    expect(screen.getByText(episode.roleplay.goal)).toBeTruthy();
    expect(screen.getByText(episode.roleplay.opening).getAttribute('lang')).toBe('en');
    expect(position(0)).toBeTruthy();
    expect(screen.getByRole('list').getAttribute('aria-live')).toBe('polite');
    expect(field().maxLength).toBe(300);
  });

  it('« Écouter » seulement pour ce qui est enregistré, coupé au micro', async () => {
    const play = vi.fn().mockResolvedValue(undefined);
    const pause = vi.fn();
    vi.stubGlobal(
      'Audio',
      class {
        play = play;
        pause = pause;
        duration = 2;
        currentTime = 1;
      },
    );
    show();
    await say('Hello', 1);
    // L'ouverture a son bouton, la réplique inventée n'en a pas.
    expect(screen.getAllByRole('button', { name: fr.series.cards.listen })).toHaveLength(1);
    press(fr.series.cards.listen);
    expect(play).toHaveBeenCalled();
    await waitFor(() => expect(document.querySelector('li .bg-accent')).toBeTruthy());
    pause.mockClear();
    press(fr.series.repeat.start);
    await screen.findByRole('button', { name: fr.series.repeat.stop });
    // La coupure suit le rendu qui affiche « J'ai fini ».
    await waitFor(() => expect(pause).toHaveBeenCalled());
  });

  it('sans enregistrement, pas de « Écouter »', () => {
    show('free');
    expect(screen.queryByRole('button', { name: fr.series.cards.listen })).toBeNull();
  });

  it('« Libre » a sa consigne, son ouverture et 3 réponses', () => {
    show('free');
    expect(screen.getByText(episode.variant.prompt)).toBeTruthy();
    expect(screen.getByText(episode.variant.opening)).toBeTruthy();
    expect(position(0, 3)).toBeTruthy();
  });

  it('envoie la scène, ajoute la réplique et la correction', async () => {
    show();
    api.sendScene.mockResolvedValueOnce(
      reply(1, { fix: { better: 'I am Awa.', why: 'Le verbe manque.' } }),
    );
    type('  I Awa  ');
    press(t.send);
    expect(await screen.findByText('Answer 1')).toBeTruthy();
    expect(screen.getByText('I Awa')).toBeTruthy();
    expect(screen.getByText('I am Awa.')).toBeTruthy();
    expect(screen.getByText('Le verbe manque.')).toBeTruthy();
    expect(position(1)).toBeTruthy();
    expect(field().value).toBe('');
    expect(api.sendScene).toHaveBeenCalledWith('jeton', 's1e01', {
      step: 'act',
      turns: [
        { role: 'ai', text: episode.roleplay.opening },
        { role: 'user', text: 'I Awa' },
      ],
    });
  });

  it('n’envoie rien de vide, et une seule fois sur deux appuis', async () => {
    show();
    expect(button(t.send).disabled).toBe(true);
    type('   ');
    expect(button(t.send).disabled).toBe(true);
    api.sendScene.mockResolvedValue(reply(1));
    type('Hello');
    press(t.send);
    press(t.send);
    await screen.findByText('Answer 1');
    expect(api.sendScene).toHaveBeenCalledTimes(1);
  });

  it('en panne : le dit, garde le texte, puis réessaie sans doubler le tour', async () => {
    show();
    api.sendScene.mockRejectedValueOnce(new SceneError(503));
    type('Hello');
    press(t.send);
    expect((await screen.findByRole('alert')).textContent).toBe(t.error);
    expect(field().value).toBe('Hello');
    expect(onBlocked).toHaveBeenCalledTimes(1);
    api.sendScene.mockResolvedValueOnce(reply(1));
    press(t.retry);
    await screen.findByText('Answer 1');
    expect(screen.getAllByText('Hello')).toHaveLength(1);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(position(1)).toBeTruthy();
  });

  it('limite du jour : message dédié ; coupure réseau : bloqué aussi', async () => {
    show();
    api.sendScene.mockRejectedValueOnce(new SceneError(429));
    type('Hello');
    press(t.send);
    expect((await screen.findByRole('alert')).textContent).toBe(t.limit);
    api.sendScene.mockRejectedValueOnce(new TypeError('réseau'));
    press(t.retry);
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe(t.error));
    expect(onBlocked).toHaveBeenCalledTimes(2);
  });

  it('micro : la transcription remplit le champ sans envoyer', async () => {
    show();
    api.transcribeAnswer.mockResolvedValueOnce(' My name is Awa. ');
    press(fr.series.repeat.start);
    await screen.findByRole('button', { name: fr.series.repeat.stop });
    expect(button(t.send).disabled).toBe(true);
    press(fr.series.repeat.stop);
    await waitFor(() => expect(field().value).toBe('My name is Awa.'));
    expect(api.sendScene).not.toHaveBeenCalled();
  });

  it('micro : silence signalé, accord oublié sur 403', async () => {
    show();
    api.transcribeAnswer.mockResolvedValueOnce('...');
    press(fr.series.repeat.start);
    await screen.findByRole('button', { name: fr.series.repeat.stop });
    press(fr.series.repeat.stop);
    expect(await screen.findByText(fr.series.repeat.empty)).toBeTruthy();
    api.transcribeAnswer.mockRejectedValueOnce(new LevelAnswerError(403));
    press(fr.series.repeat.start);
    await screen.findByRole('button', { name: fr.series.repeat.stop });
    press(fr.series.repeat.stop);
    expect(await screen.findByText(t.noMic)).toBeTruthy();
    expect(onBlocked).not.toHaveBeenCalled();
  });

  it('micro refusé : le dit, la saisie reste possible', async () => {
    getUserMedia.mockRejectedValue(new Error('refus'));
    show();
    press(fr.series.repeat.start);
    expect(await screen.findByText(fr.series.repeat.denied)).toBeTruthy();
    await say('Hello', 1);
  });

  it('après la 4e réponse : plus de champ, « Continuer » et « Recommencer »', async () => {
    show();
    for (let n = 1; n <= 3; n++) await say(`Line ${n}`, n);
    expect(onDone).not.toHaveBeenCalled();
    await say('Line 4', 4);
    expect(screen.queryByLabelText(t.label)).toBeNull();
    expect(screen.getByText(t.finished)).toBeTruthy();
    expect(onDone).toHaveBeenCalledTimes(1);
    press(t.next);
    expect(onNext).toHaveBeenCalled();
    press(t.restart);
    expect(position(0)).toBeTruthy();
    expect(screen.queryByText('Line 1')).toBeNull();
  });

  it('réponse de soutien : la scène s’arrête sans valider', async () => {
    show();
    api.sendScene.mockResolvedValueOnce(reply(1, { support: true }));
    type('Hello');
    press(t.send);
    // Le soutien est en français : annoncé comme tel, sans voix anglaise.
    expect((await screen.findByText('Answer 1')).getAttribute('lang')).toBe('fr');
    expect(screen.getAllByRole('button', { name: fr.series.cards.listen })).toHaveLength(1);
    expect(screen.queryByLabelText(t.label)).toBeNull();
    expect(screen.queryByRole('button', { name: t.next })).toBeNull();
    expect(screen.queryByText(t.finished)).toBeNull();
    expect(onDone).not.toHaveBeenCalled();
    // La consigne « termine la variante » serait maladroite après un message d'aide.
    expect(onBlocked).toHaveBeenCalled();
  });

  it('ignore la réponse arrivée après « Recommencer » ou après le départ', async () => {
    let release: (value: SceneReply) => void = () => undefined;
    api.sendScene.mockImplementation(
      () => new Promise<SceneReply>((resolve) => (release = resolve)),
    );
    const view = show();
    type('Hello');
    press(t.send);
    await waitFor(() => expect(api.sendScene).toHaveBeenCalledTimes(1));
    press(t.restart);
    release(reply(1));
    await Promise.resolve();
    expect(screen.queryByText('Answer 1')).toBeNull();
    expect(position(0)).toBeTruthy();
    type('Hello');
    press(t.send);
    await waitFor(() => expect(api.sendScene).toHaveBeenCalledTimes(2));
    view.unmount();
    release(reply(2));
    await Promise.resolve();
    expect(onDone).not.toHaveBeenCalled();
  });
});
