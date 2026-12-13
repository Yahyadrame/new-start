import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ChoiceChips } from './choice-chips';

afterEach(cleanup);
const choices = ['A', 'B', 'C'].map((v) => ({ value: v, label: `Choix ${v}` }));

function Demo() {
  const [value, setValue] = useState<string[]>([]);
  return <ChoiceChips legend="Test" choices={choices} value={value} onChange={setValue} />;
}
const chip = (n: string) => screen.getByRole('button', { name: `Choix ${n}` });

describe('ChoiceChips', () => {
  it('coche et décoche plusieurs puces, et compte les choix', () => {
    render(<Demo />);
    fireEvent.click(chip('A'));
    fireEvent.click(chip('B'));
    expect(chip('A').getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('status').textContent).toBe('Choix : 2');
    fireEvent.click(chip('A'));
    expect(chip('A').getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByRole('status').textContent).toBe('Choix : 1');
  });
  it('affiche l’aide sous le libellé quand il y en a une', () => {
    render(
      <ChoiceChips
        legend="Test"
        choices={[{ value: 'A', label: 'Choix A', hint: 'Une aide' }]}
        value={[]}
        onChange={() => {}}
      />,
    );
    expect(screen.getByRole('button', { name: /Une aide/ })).toBeTruthy();
  });
  it('en tuiles, montre le mot anglais et signale seulement les ajouts', () => {
    const onPick = vi.fn();
    const choice = { value: 'A', label: 'Voyager', english: 'Travel' };
    const tile = (value: string[]) => (
      <ChoiceChips
        legend="Test"
        choices={[choice]}
        value={value}
        layout="tiles"
        onPick={onPick}
        onChange={() => {}}
      />
    );
    const { rerender } = render(tile([]));
    expect(screen.getByText('Travel').getAttribute('lang')).toBe('en');
    fireEvent.click(screen.getByRole('button', { name: /^Voyager/ }));
    rerender(tile(['A']));
    fireEvent.click(screen.getByRole('button', { name: /^Voyager/ }));
    expect(onPick.mock.calls).toEqual([[choice]]);
  });
});
