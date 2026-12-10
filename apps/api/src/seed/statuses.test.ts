import { describe, expect, it } from 'vitest';
import { toStatusItems } from './statuses.js';

const head = 'kind,topic,agent,level,headline,bodyEn,bodyFr\n';
const line = 'TIP,food,,B1,Tip,"Say please, always.","Dis toujours s’il te plaît."\n';

describe('toStatusItems', () => {
  it('lit le fichier et écarte les doublons', () => {
    const items = toStatusItems(head + line + line.replace('Say', 'SAY'));
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ topicSlug: 'food', agentSlug: null, level: 'B1' });
    expect(items[0]?.hash).toHaveLength(64);
  });

  it('garde deux entrées quand la cible change', () => {
    expect(toStatusItems(head + line + line.replace('B1', 'A2'))).toHaveLength(2);
  });

  it('désigne l’entrée et la colonne en erreur', () => {
    expect(() => toStatusItems(head + line.replace('B1', 'Z9'))).toThrow(
      'entrée 1 invalide (level)',
    );
    expect(() => toStatusItems(`${head}${line.trim()},de trop\n`)).toThrow('nombre de colonnes');
  });
});
