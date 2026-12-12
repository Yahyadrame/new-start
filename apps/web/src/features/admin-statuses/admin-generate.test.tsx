import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';

const ensureSession = vi.fn();
const generateStatuses = vi.fn();
vi.mock('../../shared/auth/session', () => ({ ensureSession }));
vi.mock('./admin-statuses-api', async (original) => ({
  ...(await original<typeof import('./admin-statuses-api')>()),
  generateStatuses,
}));
const { AdminGenerate } = await import('./admin-generate');
const { AdminStatusesError } = await import('./admin-statuses-api');

const t = fr.adminStatuses.generate;
const submit = () => fireEvent.click(screen.getByRole('button', { name: t.submit }));

beforeEach(() => {
  vi.clearAllMocks();
  ensureSession.mockResolvedValue({ accessToken: 'tok' });
  generateStatuses.mockResolvedValue({ asked: 10, kept: 8, added: 8 });
});
afterEach(cleanup);

describe('AdminGenerate', () => {
  it('envoie les valeurs par défaut, annonce le résultat et recharge la banque', async () => {
    const onDone = vi.fn();
    render(<AdminGenerate onDone={onDone} />);
    submit();
    await waitFor(() =>
      expect(generateStatuses).toHaveBeenCalledWith('tok', {
        kind: 'WORD',
        topicSlug: null,
        level: 'B1',
        count: 10,
      }),
    );
    expect((await screen.findByRole('status')).textContent).toBe(
      t.done.replace('{added}', '8').replace('{kept}', '8').replace('{asked}', '10'),
    );
    expect(onDone).toHaveBeenCalledOnce();
  });

  it('envoie les choix : type, thème, niveau, nombre borné à 20', async () => {
    render(<AdminGenerate onDone={vi.fn()} />);
    fireEvent.change(screen.getByLabelText(t.kindLabel), { target: { value: 'TIP' } });
    fireEvent.change(screen.getByLabelText(t.topicLabel), { target: { value: 'tech' } });
    fireEvent.change(screen.getByLabelText(t.levelLabel), { target: { value: 'C1' } });
    fireEvent.change(screen.getByLabelText(t.countLabel), { target: { value: '99' } });
    submit();
    await waitFor(() =>
      expect(generateStatuses).toHaveBeenCalledWith('tok', {
        kind: 'TIP',
        topicSlug: 'tech',
        level: 'C1',
        count: 20,
      }),
    );
  });

  it('dit quand aucun brouillon n’est retenu', async () => {
    generateStatuses.mockResolvedValue({ asked: 10, kept: 0, added: 0 });
    render(<AdminGenerate onDone={vi.fn()} />);
    submit();
    expect((await screen.findByRole('status')).textContent).toBe(t.none);
  });

  it('montre le message de l’API, ou un message général', async () => {
    generateStatuses.mockRejectedValueOnce(new AdminStatusesError(503, 'Aucun fournisseur IA.'));
    const onDone = vi.fn();
    render(<AdminGenerate onDone={onDone} />);
    submit();
    expect((await screen.findByRole('alert')).textContent).toBe('Aucun fournisseur IA.');
    generateStatuses.mockRejectedValueOnce(new Error('réseau'));
    submit();
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe(t.error));
    expect(onDone).not.toHaveBeenCalled();
  });

  it('ne fait rien sans session', async () => {
    ensureSession.mockResolvedValue(null);
    render(<AdminGenerate onDone={vi.fn()} />);
    submit();
    await waitFor(() => expect(ensureSession).toHaveBeenCalled());
    expect(generateStatuses).not.toHaveBeenCalled();
  });
});
