import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';

const replace = vi.fn();
const ensureSession = vi.fn();
const api = {
  fetchAdminStatuses: vi.fn(),
  fetchAdminLog: vi.fn(),
  importStatuses: vi.fn(),
  setStatusItemState: vi.fn(),
  setStatusItemsState: vi.fn(),
};
// Un objet stable, comme le routeur de Next : sinon l'effet de chargement repart à chaque rendu.
const router = { replace };
vi.mock('next/navigation', () => ({ useRouter: () => router }));
vi.mock('../../shared/auth/session', () => ({ ensureSession }));
vi.mock('./admin-statuses-api', async (original) => ({
  ...(await original<typeof import('./admin-statuses-api')>()),
  ...api,
}));
const { AdminStatusesScreen } = await import('./admin-statuses-screen');
const { AdminStatusesError } = await import('./admin-statuses-api');

const t = fr.adminStatuses;
const item = (id: string, state: string, bodyEn: string) => ({
  id,
  kind: 'WORD',
  topicSlug: null,
  agentSlug: 'jade',
  level: 'B1',
  headline: 'Mot du jour',
  bodyEn,
  bodyFr: `${bodyEn} en français`,
  source: 'seed',
  state,
});
const page = (items: ReturnType<typeof item>[], total = items.length) => ({
  items,
  total,
  counts: { DRAFT: 2, APPROVED: 1790, ARCHIVED: 100 },
});
const lastCall = () => api.fetchAdminStatuses.mock.calls.at(-1)?.[1];

beforeEach(() => {
  vi.clearAllMocks();
  ensureSession.mockResolvedValue({ accessToken: 'tok' });
  api.fetchAdminStatuses.mockResolvedValue(
    page([
      item('i1', 'APPROVED', 'borrow'),
      item('i2', 'DRAFT', 'lend'),
      item('i3', 'ARCHIVED', 'owe'),
    ]),
  );
  api.fetchAdminLog.mockResolvedValue([
    {
      id: 'l1',
      admin: 'Awa',
      action: 'import',
      detail: '2 ajoutées sur 2 lues',
      createdAt: '2026-12-12T10:00:00Z',
    },
    {
      id: 'l2',
      admin: null,
      action: 'state',
      detail: 'i9 : ARCHIVED',
      createdAt: '2026-12-12T09:00:00Z',
    },
    {
      id: 'l3',
      admin: 'Awa',
      action: 'generate',
      detail: '4 brouillons ajoutés',
      createdAt: '2026-12-12T08:00:00Z',
    },
  ]);
  api.setStatusItemState.mockResolvedValue(undefined);
  api.importStatuses.mockResolvedValue({ read: 15, added: 12 });
  api.setStatusItemsState.mockResolvedValue({ updated: 2 });
});
afterEach(cleanup);

const open = async () => {
  render(<AdminStatusesScreen />);
  await screen.findByText('borrow');
};
const tab = (name: string) => screen.getByRole('tab', { name });
// Radix change d'onglet à l'appui, pas au clic.
const goToTab = (name: string) => fireEvent.mouseDown(tab(name), { button: 0 });

describe('AdminStatusesScreen, chargement', () => {
  it('laisse le titre et la navigation au cadre de la console', () => {
    render(<AdminStatusesScreen />);
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('ouvre l’onglet « Ajouter » depuis un raccourci', async () => {
    window.history.replaceState(null, '', '?tab=add');
    render(<AdminStatusesScreen />);
    expect(await screen.findByLabelText(t.import.label)).toBeTruthy();
    window.history.replaceState(null, '', '/');
  });

  it('renvoie à l’accueil sans session', async () => {
    ensureSession.mockResolvedValue(null);
    render(<AdminStatusesScreen />);
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/'));
    expect(api.fetchAdminStatuses).not.toHaveBeenCalled();
  });

  it('dit que la page est réservée à l’équipe quand l’API répond 403', async () => {
    api.fetchAdminStatuses.mockRejectedValue(new AdminStatusesError(403));
    render(<AdminStatusesScreen />);
    expect((await screen.findByRole('alert')).textContent).toBe(t.forbidden);
  });

  it('affiche une erreur claire quand le chargement échoue', async () => {
    api.fetchAdminStatuses.mockRejectedValue(new Error('boom'));
    render(<AdminStatusesScreen />);
    expect((await screen.findByRole('alert')).textContent).toBe(t.error);
  });

  it('ouvre sur les statuts à relire, avec les compteurs', async () => {
    await open();
    expect(tab(`${t.tabs.DRAFT} (2)`).getAttribute('aria-selected')).toBe('true');
    expect(tab(`${t.tabs.APPROVED} (1790)`)).toBeTruthy();
    expect(tab(`${t.tabs.ARCHIVED} (100)`)).toBeTruthy();
    expect(screen.getByText(t.total.replace('{total}', '3'))).toBeTruthy();
    expect(screen.getByText('borrow en français')).toBeTruthy();
    expect(screen.queryByRole('region', { name: t.log.title })).toBeNull();
    expect(screen.queryByLabelText(t.import.label)).toBeNull();
    expect(lastCall()).toEqual({ state: 'DRAFT', q: '', page: 1 });
  });

  it('range le journal dans son onglet', async () => {
    await open();
    goToTab(t.tabs.log);
    const log = screen.getByRole('region', { name: t.log.title });
    expect(within(log).getByText(`${t.log.import} · Awa`)).toBeTruthy();
    expect(within(log).getByText(`${t.log.state} · ${t.log.unknown}`)).toBeTruthy();
    expect(within(log).getByText(`${t.log.generate} · Awa`)).toBeTruthy();
    expect(screen.queryByText('borrow')).toBeNull();
  });

  it('accorde « entrée » au singulier', async () => {
    api.fetchAdminStatuses.mockResolvedValue(page([item('i1', 'APPROVED', 'borrow')]));
    await open();
    expect(screen.getByText(t.totalOne)).toBeTruthy();
  });

  it('dit quand rien ne correspond', async () => {
    api.fetchAdminStatuses.mockResolvedValue(page([]));
    api.fetchAdminLog.mockResolvedValue([]);
    render(<AdminStatusesScreen />);
    expect(await screen.findByText(t.empty)).toBeTruthy();
    goToTab(t.tabs.log);
    expect(screen.getByText(t.log.empty)).toBeTruthy();
  });
});

describe('AdminStatusesScreen, filtres, recherche et pages', () => {
  it('filtre par onglet et revient à la première page', async () => {
    api.fetchAdminStatuses.mockResolvedValue(page([item('i1', 'APPROVED', 'borrow')], 120));
    await open();
    fireEvent.click(screen.getByRole('button', { name: t.next }));
    await waitFor(() => expect(lastCall().page).toBe(2));
    goToTab(`${t.tabs.APPROVED} (1790)`);
    await waitFor(() => expect(lastCall()).toEqual({ state: 'APPROVED', q: '', page: 1 }));
  });

  it('cherche dans les textes', async () => {
    await open();
    fireEvent.change(screen.getByLabelText(t.searchLabel), { target: { value: '  borrow ' } });
    fireEvent.click(screen.getByRole('button', { name: t.searchButton }));
    await waitFor(() => expect(lastCall()).toEqual({ state: 'DRAFT', q: 'borrow', page: 1 }));
  });

  it('parcourt les pages sans sortir des bornes', async () => {
    api.fetchAdminStatuses.mockResolvedValue(page([item('i1', 'APPROVED', 'borrow')], 120));
    await open();
    expect(screen.getByText(t.page.replace('{page}', '1').replace('{pages}', '3'))).toBeTruthy();
    expect(screen.getByRole('button', { name: t.previous }).hasAttribute('disabled')).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: t.next }));
    await waitFor(() => expect(lastCall().page).toBe(2));
    fireEvent.click(screen.getByRole('button', { name: t.previous }));
    await waitFor(() => expect(lastCall().page).toBe(1));
  });

  it('désactive « suivant » sur la dernière page', async () => {
    await open();
    expect(screen.getByRole('button', { name: t.next }).hasAttribute('disabled')).toBe(true);
  });
});

describe('AdminStatusesScreen, changement d’état', () => {
  it('propose les changements selon l’état de l’entrée', async () => {
    await open();
    const label = (a: string, body: string) =>
      t.actionFor.replace('{action}', a).replace('{headline}', body);
    expect(screen.getByRole('button', { name: label(t.archive, 'borrow') })).toBeTruthy();
    expect(screen.getByRole('button', { name: label(t.toDraft, 'borrow') })).toBeTruthy();
    expect(screen.getByRole('button', { name: label(t.approve, 'lend') })).toBeTruthy();
    expect(screen.getByRole('button', { name: label(t.approve, 'owe') })).toBeTruthy();
    expect(screen.queryByRole('button', { name: label(t.archive, 'owe') })).toBeNull();
  });

  it('archive une entrée puis recharge la liste', async () => {
    await open();
    const before = api.fetchAdminStatuses.mock.calls.length;
    fireEvent.click(
      screen.getByRole('button', {
        name: t.actionFor.replace('{action}', t.archive).replace('{headline}', 'borrow'),
      }),
    );
    await waitFor(() =>
      expect(api.setStatusItemState).toHaveBeenCalledWith('tok', 'i1', 'ARCHIVED'),
    );
    await waitFor(() => expect(api.fetchAdminStatuses.mock.calls.length).toBeGreaterThan(before));
  });

  it('prévient quand le changement n’est pas enregistré', async () => {
    api.setStatusItemState.mockRejectedValue(new AdminStatusesError(500));
    await open();
    fireEvent.click(
      screen.getByRole('button', {
        name: t.actionFor.replace('{action}', t.archive).replace('{headline}', 'borrow'),
      }),
    );
    expect((await screen.findByRole('alert')).textContent).toBe(t.saveError);
  });
});

describe('AdminStatusesScreen, import', () => {
  const openImport = async () => {
    await open();
    goToTab(t.tabs.add);
  };
  const pick = (content: string) => {
    const input = screen.getByLabelText(t.import.label) as HTMLInputElement;
    const file = new File([content], 'statuts.csv', { type: 'text/csv' });
    fireEvent.change(input, { target: { files: [file] } });
  };

  it('envoie le fichier et dit combien sont ajoutées', async () => {
    await openImport();
    pick('kind,topic\nTIP,food');
    const msg = await screen.findByRole('status');
    expect(msg.textContent).toBe(t.import.done.replace('{added}', '12').replace('{read}', '15'));
    expect(api.importStatuses).toHaveBeenCalledWith('tok', 'kind,topic\nTIP,food');
  });

  it('montre la ligne en cause quand le fichier est refusé', async () => {
    api.importStatuses.mockRejectedValue(
      new AdminStatusesError(400, 'Statuts : entrée 2 invalide (level)'),
    );
    await openImport();
    pick('x');
    expect((await screen.findByRole('alert')).textContent).toBe(
      'Statuts : entrée 2 invalide (level)',
    );
  });

  it('donne un message général quand l’API ne dit rien', async () => {
    api.importStatuses.mockRejectedValue(new Error('réseau'));
    await openImport();
    pick('x');
    expect((await screen.findByRole('alert')).textContent).toBe(t.import.error);
  });

  it('ne fait rien quand aucun fichier n’est choisi', async () => {
    await openImport();
    fireEvent.change(screen.getByLabelText(t.import.label), { target: { files: [] } });
    expect(api.importStatuses).not.toHaveBeenCalled();
  });
});

describe('AdminStatusesScreen, relecture par lots', () => {
  const box = (body: string) =>
    screen.getByRole('checkbox', { name: t.batch.select.replace('{body}', body) });

  it('n’affiche les boutons de lot qu’une fois des entrées cochées', async () => {
    await open();
    expect(screen.queryByRole('button', { name: t.batch.approve })).toBeNull();
    fireEvent.click(box('borrow'));
    expect(screen.getByText(t.batch.countOne)).toBeTruthy();
    fireEvent.click(box('lend'));
    expect(screen.getByText(t.batch.count.replace('{n}', '2'))).toBeTruthy();
    fireEvent.click(box('lend'));
    expect(screen.getByText(t.batch.countOne)).toBeTruthy();
  });

  it('coche et décoche toute la page', async () => {
    await open();
    const all = screen.getByRole('checkbox', { name: t.batch.selectAll }) as HTMLInputElement;
    fireEvent.click(all);
    expect(screen.getByText(t.batch.count.replace('{n}', '3'))).toBeTruthy();
    expect(all.checked).toBe(true);
    fireEvent.click(all);
    expect(screen.queryByText(t.batch.count.replace('{n}', '3'))).toBeNull();
    expect((box('borrow') as HTMLInputElement).checked).toBe(false);
  });

  it('valide la sélection d’un seul appel, puis recharge et vide la sélection', async () => {
    await open();
    const before = api.fetchAdminStatuses.mock.calls.length;
    fireEvent.click(box('lend'));
    fireEvent.click(box('owe'));
    fireEvent.click(screen.getByRole('button', { name: t.batch.approve }));
    await waitFor(() =>
      expect(api.setStatusItemsState).toHaveBeenCalledWith('tok', ['i2', 'i3'], 'APPROVED'),
    );
    expect((await screen.findByRole('status')).textContent).toBe(
      t.batch.done.replace('{updated}', '2'),
    );
    await waitFor(() => expect(api.fetchAdminStatuses.mock.calls.length).toBeGreaterThan(before));
    expect(screen.queryByRole('button', { name: t.batch.approve })).toBeNull();
  });

  it('archive la sélection', async () => {
    await open();
    fireEvent.click(box('borrow'));
    fireEvent.click(screen.getByRole('button', { name: t.batch.archive }));
    await waitFor(() =>
      expect(api.setStatusItemsState).toHaveBeenCalledWith('tok', ['i1'], 'ARCHIVED'),
    );
  });

  it('garde la sélection et prévient quand le lot n’est pas enregistré', async () => {
    api.setStatusItemsState.mockRejectedValue(new AdminStatusesError(500));
    await open();
    fireEvent.click(box('borrow'));
    fireEvent.click(screen.getByRole('button', { name: t.batch.approve }));
    expect((await screen.findByRole('alert')).textContent).toBe(t.saveError);
    expect(screen.getByText(t.batch.countOne)).toBeTruthy();
  });

  it('vide la sélection quand on change de filtre', async () => {
    await open();
    fireEvent.click(box('borrow'));
    goToTab(`${t.tabs.ARCHIVED} (100)`);
    await waitFor(() => expect(lastCall().state).toBe('ARCHIVED'));
    expect(screen.queryByText(t.batch.countOne)).toBeNull();
  });
});
