import { describe, expect, it, vi } from 'vitest';
import {
  AdminStatusesService,
  LOG_LIMIT,
  PAGE_SIZE,
  type AdminStatusesStore,
} from './admin-statuses.js';

const head = 'kind,topic,agent,level,headline,bodyEn,bodyFr\n';
const line = (word: string) => `TIP,food,,B1,Tip,"Say ${word}.","Dis ${word}."\n`;

function makeStore(over: Partial<AdminStatusesStore> = {}): AdminStatusesStore {
  return {
    counts: vi.fn().mockResolvedValue({ DRAFT: 1, APPROVED: 5, ARCHIVED: 2 }),
    list: vi.fn().mockResolvedValue({ items: [], total: 0 }),
    add: vi.fn().mockResolvedValue(2),
    addDrafts: vi.fn().mockResolvedValue(2),
    setState: vi.fn().mockResolvedValue(true),
    setStates: vi.fn().mockResolvedValue(3),
    log: vi.fn().mockResolvedValue(undefined),
    recentLogs: vi.fn().mockResolvedValue([]),
    ...over,
  };
}

describe('AdminStatusesService.list', () => {
  it('rend la page demandée avec les compteurs par état', async () => {
    const store = makeStore({ list: vi.fn().mockResolvedValue({ items: [], total: 8 }) });
    const out = await new AdminStatusesService(store).list({ state: 'DRAFT', q: 'tip', page: 3 });
    expect(store.list).toHaveBeenCalledWith({
      state: 'DRAFT',
      q: 'tip',
      skip: 2 * PAGE_SIZE,
      take: PAGE_SIZE,
    });
    expect(out).toEqual({ items: [], total: 8, counts: { DRAFT: 1, APPROVED: 5, ARCHIVED: 2 } });
  });

  it('ignore une recherche vide', async () => {
    const store = makeStore();
    await new AdminStatusesService(store).list({ q: '', page: 1 });
    expect(store.list).toHaveBeenCalledWith({
      state: undefined,
      q: undefined,
      skip: 0,
      take: PAGE_SIZE,
    });
  });
});

describe('AdminStatusesService.importCsv', () => {
  it('ajoute les nouveautés et le note dans le journal', async () => {
    const store = makeStore();
    const out = await new AdminStatusesService(store).importCsv(
      'a1',
      head + line('please') + line('thanks'),
    );
    expect(out).toEqual({ read: 2, added: 2 });
    expect(store.add).toHaveBeenCalledWith([
      expect.objectContaining({ headline: 'Tip', bodyEn: 'Say please.' }),
      expect.objectContaining({ bodyEn: 'Say thanks.' }),
    ]);
    expect(store.log).toHaveBeenCalledWith('a1', 'import', '2 ajoutées sur 2 lues');
  });

  it('dit combien étaient déjà là', async () => {
    const store = makeStore({ add: vi.fn().mockResolvedValue(1) });
    await new AdminStatusesService(store).importCsv('a1', head + line('please') + line('thanks'));
    expect(store.log).toHaveBeenCalledWith('a1', 'import', '1 ajoutées sur 2 lues');
  });

  it.each([[undefined], [''], ['   \n'], [{ csv: 'x' }]])(
    'refuse un corps vide ou pas en texte (%j)',
    async (body) => {
      const store = makeStore();
      await expect(new AdminStatusesService(store).importCsv('a1', body)).rejects.toMatchObject({
        status: 400,
        response: { code: 'INVALID_CSV' },
      });
      expect(store.add).not.toHaveBeenCalled();
    },
  );

  it('désigne la ligne en erreur et n’ajoute rien', async () => {
    const store = makeStore();
    const bad = head + line('please') + 'TIP,food,,Z9,Tip,"a","b"\n';
    await expect(new AdminStatusesService(store).importCsv('a1', bad)).rejects.toMatchObject({
      status: 400,
      response: {
        code: 'INVALID_CSV',
        message: expect.stringContaining('entrée 2 invalide (level)'),
      },
    });
    expect(store.add).not.toHaveBeenCalled();
    expect(store.log).not.toHaveBeenCalled();
  });

  it('refuse un fichier qui ne contient que les titres', async () => {
    const store = makeStore();
    await expect(new AdminStatusesService(store).importCsv('a1', head)).rejects.toMatchObject({
      status: 400,
    });
  });
});

describe('AdminStatusesService.setState', () => {
  it('change l’état et le note dans le journal', async () => {
    const store = makeStore();
    await new AdminStatusesService(store).setState('a1', 'i1', 'ARCHIVED');
    expect(store.setState).toHaveBeenCalledWith('i1', 'ARCHIVED');
    expect(store.log).toHaveBeenCalledWith('a1', 'state', 'i1 : ARCHIVED');
  });

  it('répond 404 si l’entrée n’existe pas, sans rien noter', async () => {
    const store = makeStore({ setState: vi.fn().mockResolvedValue(false) });
    await expect(
      new AdminStatusesService(store).setState('a1', 'nope', 'APPROVED'),
    ).rejects.toMatchObject({
      status: 404,
    });
    expect(store.log).not.toHaveBeenCalled();
  });
});

describe('AdminStatusesService.setStates', () => {
  it('change l’état du lot et le note en une seule ligne', async () => {
    const store = makeStore();
    const out = await new AdminStatusesService(store).setStates(
      'a1',
      ['i1', 'i2', 'i3'],
      'APPROVED',
    );
    expect(out).toEqual({ updated: 3 });
    expect(store.setStates).toHaveBeenCalledWith(['i1', 'i2', 'i3'], 'APPROVED');
    expect(store.log).toHaveBeenCalledTimes(1);
    expect(store.log).toHaveBeenCalledWith('a1', 'state', '3 entrées : APPROVED');
  });

  it('note ce qui a vraiment changé quand certaines entrées n’existent plus', async () => {
    const store = makeStore({ setStates: vi.fn().mockResolvedValue(1) });
    const out = await new AdminStatusesService(store).setStates('a1', ['i1', 'gone'], 'ARCHIVED');
    expect(out).toEqual({ updated: 1 });
    expect(store.log).toHaveBeenCalledWith('a1', 'state', '1 entrées : ARCHIVED');
  });
});

describe('AdminStatusesService.logs', () => {
  it('lit les dernières actions', async () => {
    const store = makeStore();
    await new AdminStatusesService(store).logs();
    expect(store.recentLogs).toHaveBeenCalledWith(LOG_LIMIT);
  });
});
