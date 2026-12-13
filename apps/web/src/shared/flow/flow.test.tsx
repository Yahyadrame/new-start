import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BackControl, CodeInput, Coach, FlowShell, Progress } from './flow';

afterEach(cleanup);

describe("habillage des écrans d'inscription", () => {
  it('entoure le contenu et montre le personnage à côté sur ordinateur', () => {
    const { container } = render(<FlowShell>contenu</FlowShell>);
    expect(screen.getByRole('main').textContent).toContain('contenu');
    expect(container.querySelector('aside img')?.getAttribute('src')).toBe('/welcome/hero.webp');
  });
  it('revient en arrière par un lien ou par un bouton', () => {
    const onClick = vi.fn();
    render(
      <>
        <BackControl href="/" />
        <BackControl onClick={onClick} />
      </>,
    );
    expect(screen.getByRole('link', { name: 'Retour' }).getAttribute('href')).toBe('/');
    fireEvent.click(screen.getByRole('button', { name: 'Retour' }));
    expect(onClick).toHaveBeenCalledOnce();
  });
  it("annonce l'étape et remplit la barre", () => {
    render(<Progress label="Étape 2 sur 3" percent={75} />);
    const bar = screen.getByRole('img', { name: 'Étape 2 sur 3' });
    expect((bar.firstElementChild as HTMLElement).style.width).toBe('75%');
  });
  it('met la question en titre, dans la bulle du personnage', () => {
    render(<Coach title="Content de te revoir" />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Content de te revoir');
  });
  it('dessine six cases autour d’un seul champ, sans lettres', () => {
    const onValue = vi.fn();
    const { container } = render(<CodeInput aria-label="Code" value="48" onValue={onValue} />);
    const boxes = [...container.querySelectorAll('[aria-hidden="true"] span')];
    expect(boxes.map((box) => box.textContent)).toEqual(['4', '8', '', '', '', '']);
    fireEvent.change(screen.getByRole('textbox', { name: 'Code' }), { target: { value: '48a1' } });
    expect(onValue).toHaveBeenCalledWith('481');
  });
});
