import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';

const api = {
  fetchSurprises: vi.fn(),
  createSurprise: vi.fn(),
  updateSurprise: vi.fn(),
  deleteSurprise: vi.fn(),
};
vi.mock('../../shared/auth/session', () => ({
  ensureSession: () => Promise.resolve({ accessToken: 'tok' }),
}));
vi.mock('./admin-surprises-api', () => api);
const { AdminSurprises } = await import('./admin-surprises');

const t = fr.adminShell.content.surprises;
const item = { id: 'a', expression: 'No worries', meaningFr: 'M', example: 'E', exampleFr: 'F' };
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const fill = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const editName = t.editFor.replace('{title}', item.expression);
const mount = async () => {
  render(<AdminSurprises />);
  await screen.findByText('No worries');
};

beforeEach(() => {
  vi.clearAllMocks();
  api.fetchSurprises.mockResolvedValue([item]);
});
afterEach(cleanup);

it('ajoute une expression puis recharge la liste', async () => {
  await mount();
  click(t.create);
  fill(t.fields.expression, 'You bet');
  fill(t.fields.meaningFr, 'Bien sûr');
  fill(t.fields.example, 'Coming? You bet!');
  fill(t.fields.exampleFr, 'Tu viens ? Bien sûr !');
  click(t.add);
  await waitFor(() => expect(api.fetchSurprises).toHaveBeenCalledTimes(2));
  expect(api.createSurprise).toHaveBeenCalledWith(
    'tok',
    expect.objectContaining({ expression: 'You bet' }),
  );
});

it('modifie puis supprime une expression', async () => {
  await mount();
  click(editName);
  fill(t.fields.meaningFr, 'Aucun souci');
  click(t.save);
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(api.updateSurprise).toHaveBeenCalledWith(
    'tok',
    'a',
    expect.objectContaining({ meaningFr: 'Aucun souci' }),
  );
  click(editName);
  click(t.remove);
  await waitFor(() => expect(api.deleteSurprise).toHaveBeenCalledWith('tok', 'a'));
});

it('garde la fenêtre et la saisie quand l’enregistrement échoue', async () => {
  api.updateSurprise.mockRejectedValue(new Error('500'));
  await mount();
  click(editName);
  click(t.save);
  expect((await screen.findByRole('alert')).textContent).toBe(t.saveError);
  expect(screen.getByRole('dialog')).toBeTruthy();
});

it('dit quand la liste est vide ou ne se charge pas', async () => {
  api.fetchSurprises.mockResolvedValue([]);
  render(<AdminSurprises />);
  expect(await screen.findByText(t.empty)).toBeTruthy();
  cleanup();
  api.fetchSurprises.mockRejectedValue(new Error('500'));
  render(<AdminSurprises />);
  expect((await screen.findByRole('alert')).textContent).toBe(t.loadError);
});
