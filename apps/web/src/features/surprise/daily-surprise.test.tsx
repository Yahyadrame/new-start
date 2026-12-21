import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';

const ensureSession = vi.fn();
const speak = vi.fn();
const fetchMock = vi.fn();
vi.mock('../../shared/auth/session', () => ({ ensureSession }));
vi.mock('../../shared/sound/sound', () => ({ speak, stopSpeaking: vi.fn() }));
const { DailySurprise } = await import('./daily-surprise');

const t = fr.surprise;
const item = {
  id: 'a',
  expression: 'Break a leg',
  meaningFr: 'Bonne chance',
  example: 'Break a leg tonight!',
  exampleFr: 'Bonne chance pour ce soir !',
};
const answer = (surprise: unknown, ok = true) => ({ ok, json: async () => ({ surprise }) });

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal('fetch', fetchMock);
  ensureSession.mockResolvedValue({ accessToken: 'tok' });
  fetchMock.mockResolvedValue(answer(item));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('DailySurprise', () => {
  it('montre l’expression, puis joue la scène bonus à la demande', async () => {
    render(<DailySurprise />);
    expect(await screen.findByText(item.expression)).toBeTruthy();
    expect(screen.queryByText(item.example)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: t.play }));
    expect(screen.getByRole('img', { name: t.scene })).toBeTruthy();
    expect(screen.getByText(item.exampleFr)).toBeTruthy();
    expect(speak).toHaveBeenCalledWith(item.example);
    expect(screen.getByRole('button', { name: t.replay })).toBeTruthy();
  });

  it.each([
    ['la liste est vide', () => answer(null)],
    ['l’API refuse', () => answer(item, false)],
  ])('ne montre rien quand %s', async (_, response) => {
    fetchMock.mockResolvedValue(response());
    const { container } = render(<DailySurprise />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(container.textContent).toBe('');
  });

  it('ne demande rien sans session', async () => {
    ensureSession.mockResolvedValue(null);
    render(<DailySurprise />);
    await waitFor(() => expect(ensureSession).toHaveBeenCalled());
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
