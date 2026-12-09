import { describe, expect, it } from 'vitest';
import { examplesPrompt, parseExamples } from './examples.js';

const targets = [
  { id: 1, text: 'You know', meaningFr: 'tu sais' },
  { id: 2, text: 'I mean', meaningFr: 'je veux dire' },
];

describe('parseExamples', () => {
  it('garde la phrase qui contient l’expression, sans tenir compte de la casse', () => {
    const raw = JSON.stringify([{ id: 1, sentence: 'It was late, you know, so we left.' }]);
    expect(parseExamples(raw, targets).get(1)).toBe('It was late, you know, so we left.');
  });
  it('écarte une phrase sans l’expression, trop courte, avec guillemets ou d’un id inconnu', () => {
    const raw = JSON.stringify([
      { id: 1, sentence: 'We left early because of the rain.' },
      { id: 2, sentence: 'I mean it.' },
      { id: 2, sentence: 'He said "I mean it" to everyone here.' },
      { id: 9, sentence: 'You know what I mean really well.' },
    ]);
    expect(parseExamples(raw, targets).size).toBe(0);
  });
  it('accepte une réponse entourée de ```json', () => {
    const raw = '```json\n[{"id":2,"sentence":"I mean, it was fine, honestly."}]\n```';
    expect(parseExamples(raw, targets).has(2)).toBe(true);
  });
  it('rend une liste vide si le format est faux', () => {
    expect(parseExamples('{"a":1}', targets).size).toBe(0);
    expect(parseExamples('pas du json', targets).size).toBe(0);
  });
});

describe('examplesPrompt', () => {
  it('met une expression par ligne', () => {
    expect(examplesPrompt(targets)).toBe('1 | You know | tu sais\n2 | I mean | je veux dire');
  });
});
