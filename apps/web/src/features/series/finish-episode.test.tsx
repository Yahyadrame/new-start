import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';

const ensureSession = vi.fn();
vi.mock('../../shared/auth/session', () => ({ ensureSession }));
const fetchSeries = vi.fn();
const completeEpisode = vi.fn();
vi.mock('./series-api', () => ({ fetchSeries, completeEpisode }));
const { FinishEpisode } = await import('./finish-episode');

const t = fr.series;
const button = () => screen.getByRole('button', { name: t.finish });

beforeEach(() => {
  ensureSession.mockResolvedValue({ accessToken: 'jeton' });
  fetchSeries.mockResolvedValue({ s1e01: 'available' });
});
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

describe('FinishEpisode', () => {
  it('enregistre l’épisode puis annonce le suivant pour demain', async () => {
    completeEpisode.mockResolvedValue({ s1e01: 'done' });
    render(<FinishEpisode id="s1e01" canFinish />);
    fireEvent.click(button());
    expect((await screen.findByRole('status')).textContent).toBe(`${t.finished} ${t.nextTomorrow}`);
    expect(completeEpisode).toHaveBeenCalledWith('jeton', 's1e01');
  });

  it('n’annonce pas de suivant après le dernier épisode', async () => {
    fetchSeries.mockResolvedValue({ s1e07: 'done' });
    render(<FinishEpisode id="s1e07" canFinish={false} />);
    expect((await screen.findByRole('status')).textContent).toBe(t.finished);
  });

  it('remplace le bouton par une explication si l’épisode est fermé', async () => {
    fetchSeries.mockResolvedValue({ s1e02: 'locked' });
    render(<FinishEpisode id="s1e02" canFinish={false} />);
    expect(await screen.findByText(t.notOpen)).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('garde le bouton et signale l’échec de l’envoi', async () => {
    fetchSeries.mockRejectedValue(new Error('réseau'));
    completeEpisode.mockRejectedValue(new Error('réseau'));
    render(<FinishEpisode id="s1e01" canFinish />);
    fireEvent.click(button());
    expect((await screen.findByRole('alert')).textContent).toBe(t.finishError);
    expect(button()).toBeTruthy();
  });

  it('attend la fin de la variante libre avant de proposer le bouton', async () => {
    render(<FinishEpisode id="s1e01" canFinish={false} />);
    expect(await screen.findByText(t.finishAfterFree)).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
