import { describe, expect, it } from 'vitest';
import { isValidStress, parseStress, stressPrompt } from './stress.js';

const targets = [
  { id: 1, text: 'comfortable' },
  { id: 2, text: 'about' },
  { id: 3, text: 'the' },
];

describe('isValidStress', () => {
  it('accepte une coupe cohérente avec une seule syllabe forte', () => {
    expect(isValidStress('about', 'a-BOUT')).toBe(true);
    expect(isValidStress('comfortable', 'COM-fort-a-ble')).toBe(true);
  });
  it('refuse : mot qui ne se reforme pas, 0 ou 2 majuscules, une seule syllabe', () => {
    expect(isValidStress('about', 'a-BOT')).toBe(false);
    expect(isValidStress('about', 'a-bout')).toBe(false);
    expect(isValidStress('about', 'A-BOUT')).toBe(false);
    expect(isValidStress('the', 'THE')).toBe(false);
    expect(isValidStress('about', 'a--BOUT')).toBe(false);
  });
});

describe('parseStress', () => {
  it('garde les réponses valides, note les monosyllabes, écarte le reste', () => {
    const raw = JSON.stringify([
      { id: 1, syllables: 'COM-fort-a-ble' },
      { id: 2, syllables: 'a-bout' },
      { id: 3, syllables: '' },
      { id: 9, syllables: 'x-Y' },
    ]);
    expect([...parseStress(raw, targets)]).toEqual([
      [1, 'COM-fort-a-ble'],
      [3, ''],
    ]);
  });
  it('accepte une clôture ```json', () => {
    const raw = '```json\n[{"id":2,"syllables":"a-BOUT"}]\n```';
    expect(parseStress(raw, targets).get(2)).toBe('a-BOUT');
  });
  it('rend vide si la réponse est illisible', () => {
    expect(parseStress('pas du json', targets).size).toBe(0);
    expect(parseStress('{"a":1}', targets).size).toBe(0);
  });
});

it('stressPrompt liste « id | mot »', () => {
  expect(stressPrompt(targets)).toBe('1 | comfortable\n2 | about\n3 | the');
});
