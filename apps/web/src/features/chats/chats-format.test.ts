import type { ConversationItem } from '@newstart/shared';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  applyFilter,
  dayLabel,
  previewText,
  FILTERS,
  formatHour,
  formatWhen,
  MAIN_FILTERS,
  matchesQuery,
  MORE_FILTERS,
  splitMatch,
} from './chats-format';

const item = (id: string, category: string, unreadCount: number) =>
  ({ id, unreadCount, agent: { category } }) as ConversationItem;
const items = [item('a', 'Quotidien', 1), item('b', 'Pro', 0), item('c', 'Quotidien', 0)];

describe('applyFilter', () => {
  it('garde tout, les non lus, ou une catégorie', () => {
    expect(applyFilter(items, 'all')).toHaveLength(3);
    expect(applyFilter(items, 'unread').map((i) => i.id)).toEqual(['a']);
    expect(applyFilter(items, 'Quotidien').map((i) => i.id)).toEqual(['a', 'c']);
    expect(applyFilter(items, 'Voyage')).toEqual([]);
  });
});

describe('FILTERS', () => {
  it('montre trois filtres et range les autres catégories dans le menu', () => {
    expect(MAIN_FILTERS).toEqual(['all', 'unread', 'Quotidien']);
    expect(MORE_FILTERS).toEqual(['Pro', 'Business', 'Voyage']);
    expect(FILTERS).toHaveLength(6);
  });
});

describe('formatWhen', () => {
  const at = (...d: [number, number, number, number?, number?]) => new Date(...d).toISOString();
  const now = new Date(2026, 10, 18, 15, 0); // mercredi 18 novembre
  afterEach(() => vi.unstubAllEnvs());

  it("affiche l'heure pour aujourd'hui, même un peu en avance sur l'horloge", () => {
    expect(formatWhen(at(2026, 10, 18, 9, 5), now)).toBe('09:05');
    expect(formatWhen(at(2026, 10, 19, 0, 1), new Date(2026, 10, 18, 23, 59))).toBe('00:01');
  });
  it('dit « Hier » dès que minuit est passé', () => {
    expect(formatWhen(at(2026, 10, 17, 23, 59), new Date(2026, 10, 18, 0, 1))).toBe('Hier');
    expect(formatWhen(at(2026, 10, 17, 0, 0), now)).toBe('Hier');
  });
  it('nomme le jour de 2 à 6 jours', () => {
    expect(formatWhen(at(2026, 10, 16, 23, 59), now)).toBe('Lundi');
    expect(formatWhen(at(2026, 10, 12, 0, 0), now)).toBe('Jeudi');
  });
  it('donne la date complète à partir de 7 jours', () => {
    expect(formatWhen(at(2026, 10, 11, 23, 59), now)).toBe('11/11/2026');
    expect(formatWhen(at(2026, 0, 5, 9, 0), now)).toBe('05/01/2026');
  });
  it("compte les jours à travers un changement d'année", () => {
    const january = new Date(2027, 0, 2, 10, 0);
    expect(formatWhen(at(2027, 0, 1, 9, 0), january)).toBe('Hier');
    expect(formatWhen(at(2026, 11, 31, 9, 0), january)).toBe('Jeudi');
    expect(formatWhen(at(2026, 11, 20, 9, 0), january)).toBe('20/12/2026');
  });
  it.each([
    ["à l'heure d'été (journée de 23 h)", 2],
    ["à l'heure d'hiver (journée de 25 h)", 9],
  ])('compte les jours au passage %s', (_label, month) => {
    vi.stubEnv('TZ', 'Europe/Paris');
    const day = month === 2 ? 29 : 25; // dimanches 29 mars et 25 octobre 2026
    const change = new Date(2026, month, day);
    const after = new Date(2026, month, day + 1);
    expect(after.getTime() - change.getTime()).not.toBe(86_400_000);
    expect(formatWhen(at(2026, month, day, 0, 30), new Date(2026, month, day + 1, 0, 30))).toBe(
      'Hier',
    );
    expect(formatWhen(at(2026, month, day - 1, 12, 0), new Date(2026, month, day + 5, 12, 0))).toBe(
      'Samedi',
    );
    expect(formatWhen(at(2026, month, day - 1, 12, 0), new Date(2026, month, day + 6, 12, 0))).toBe(
      `${day - 1}/${String(month + 1).padStart(2, '0')}/2026`,
    );
  });
});

describe('matchesQuery', () => {
  const chats = [
    { id: 'a', agent: { name: 'Élodie' }, lastMessage: { text: 'See you' } },
    { id: 'b', agent: { name: 'Sam' }, lastMessage: null },
  ] as ConversationItem[];

  it('garde tout quand la recherche est vide', () => {
    expect(matchesQuery(chats, '   ')).toHaveLength(2);
  });

  it('cherche dans le prénom et le dernier message, sans accents ni casse', () => {
    expect(matchesQuery(chats, 'elodie').map((i) => i.id)).toEqual(['a']);
    expect(matchesQuery(chats, 'YOU').map((i) => i.id)).toEqual(['a']);
    expect(matchesQuery(chats, 'sam').map((i) => i.id)).toEqual(['b']);
    expect(matchesQuery(chats, 'zzz')).toEqual([]);
  });
});

describe('dayLabel', () => {
  const now = new Date(2026, 10, 24, 15, 0);
  it("dit Aujourd'hui, Hier, puis la date", () => {
    expect(dayLabel(new Date(2026, 10, 24, 8, 0).toISOString(), now)).toBe("Aujourd'hui");
    expect(dayLabel(new Date(2026, 10, 23, 23, 0).toISOString(), now)).toBe('Hier');
    expect(dayLabel(new Date(2026, 10, 17, 9, 0).toISOString(), now)).toContain('17');
  });
  it("ajoute l'année quand ce n'est pas la même", () => {
    expect(dayLabel(new Date(2025, 10, 17, 9, 0).toISOString(), now)).toContain('2025');
  });
});

describe('formatHour', () => {
  it("donne l'heure sur deux chiffres", () => {
    expect(formatHour(new Date(2026, 10, 24, 9, 5).toISOString())).toBe('09:05');
  });
});

describe('splitMatch', () => {
  it('marque chaque occurrence sans tenir compte de la casse', () => {
    expect(splitMatch('Hello hello world', 'HELLO')).toEqual([
      { text: 'Hello', match: true },
      { text: ' ', match: false },
      { text: 'hello', match: true },
      { text: ' world', match: false },
    ]);
  });

  it('prend les caractères spéciaux au pied de la lettre', () => {
    expect(splitMatch('a (b) c', '(b)')).toEqual([
      { text: 'a ', match: false },
      { text: '(b)', match: true },
      { text: ' c', match: false },
    ]);
  });

  it('rend le texte entier quand la recherche est vide ou absente', () => {
    expect(splitMatch('abc', '  ')).toEqual([{ text: 'abc', match: false }]);
    expect(splitMatch('abc', 'z')).toEqual([{ text: 'abc', match: false }]);
  });
});

describe('previewText', () => {
  it('rend le texte quand il y en a un, même pour un vocal', () => {
    expect(previewText('Hello')).toBe('Hello');
    expect(previewText('I am home', 'AUDIO')).toBe('I am home');
  });

  it('nomme un vocal ou une photo sans texte', () => {
    expect(previewText('', 'IMAGE')).toBe('Photo');
    expect(previewText('', 'AUDIO')).toBe('Message vocal');
    expect(previewText('')).toBe('');
  });
});
