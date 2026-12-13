import { cleanup, render, screen } from '@testing-library/react';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { WelcomeScreen } from './welcome-screen';

afterEach(cleanup);

describe('WelcomeScreen', () => {
  it('affiche le titre, la promesse et le logo', () => {
    render(<WelcomeScreen />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      'Parle anglais. Pour de vrai.',
    );
    expect(screen.getByAltText('Logo new start').getAttribute('src')).toBe('/logo-icon.svg');
    expect(screen.getByText(/15 minutes par jour/)).toBeTruthy();
  });
  it('montre le personnage et des images qui existent', () => {
    const { container } = render(<WelcomeScreen />);
    expect(screen.getByAltText(/casque/)).toBeTruthy();
    const sources = [...container.querySelectorAll('img')].map(
      (img) => img.getAttribute('src') ?? '',
    );
    expect(sources).toContain('/welcome/hero.webp');
    for (const src of sources) expect(existsSync(join('public', src))).toBe(true);
  });
  it('entoure le personnage de trois bulles en anglais', () => {
    render(<WelcomeScreen />);
    const bubbles = screen.getByRole('list', { name: 'Exemple de conversation en anglais' });
    expect(bubbles.getAttribute('lang')).toBe('en');
    expect([...bubbles.querySelectorAll('li')].map((li) => li.textContent)).toEqual([
      'Great! You’re doing well.',
      'Let’s learn English together!',
      'Keep going!',
    ]);
  });
  it('présente les trois avantages', () => {
    render(<WelcomeScreen />);
    const list = screen.getByRole('list', { name: 'Ce que propose new start' });
    expect([...list.querySelectorAll('li')].map((li) => li.textContent)).toEqual([
      'Conversations réelles',
      'Histoires interactives',
      '15 min par jour',
    ]);
  });
  it("mène à l'inscription et à la connexion avec de vrais liens", () => {
    render(<WelcomeScreen />);
    expect(screen.getByRole('link', { name: 'Commencer gratuitement' }).getAttribute('href')).toBe(
      '/signup',
    );
    expect(screen.getByRole('link', { name: "J'ai déjà un compte" }).getAttribute('href')).toBe(
      '/login',
    );
  });
});
