import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';

vi.mock('../../shared/avatar/contact-avatar', () => ({
  ContactAvatar: ({ name }: { name: string }) => <span>avatar {name}</span>,
}));
const { StatusViewer, backgroundOf } = await import('./status-viewer');

const t = fr.statuses;
const status = (postId: string, name: string, bodyEn: string) => ({
  postId,
  agent: { slug: name.toLowerCase(), name, initials: name.slice(0, 1), accent: 'en-US' },
  kind: 'WORD' as const,
  headline: 'Mot du jour',
  bodyEn,
  bodyFr: `${bodyEn} en français`,
  day: '2026-12-12',
  viewed: false,
});
const queue = [
  status('p1', 'Jade', 'borrow'),
  status('p2', 'Sam', 'lend'),
  status('p3', 'Leo', 'owe'),
];

const onClose = vi.fn();
const onSeen = vi.fn();
const show = (start = 0) =>
  render(<StatusViewer queue={queue} start={start} onClose={onClose} onSeen={onSeen} />);

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

describe('StatusViewer', () => {
  it('affiche le statut en anglais, sa traduction et le contact', () => {
    show();
    expect(screen.getByRole('dialog', { name: 'Jade' })).toBeTruthy();
    expect(screen.getByText('borrow').getAttribute('lang')).toBe('en');
    expect(screen.getByText('borrow en français')).toBeTruthy();
    expect(screen.getByText(t.aiBadge)).toBeTruthy();
    expect(screen.getByText(t.position.replace('{n}', '1').replace('{total}', '3'))).toBeTruthy();
  });

  it('note le statut comme vu dès son affichage', () => {
    show(1);
    expect(onSeen).toHaveBeenCalledTimes(1);
    expect(onSeen).toHaveBeenCalledWith('p2');
  });

  it('passe au statut suivant puis revient, en notant chacun', () => {
    show();
    fireEvent.click(screen.getByRole('button', { name: t.next }));
    expect(screen.getByText('lend')).toBeTruthy();
    expect(onSeen).toHaveBeenLastCalledWith('p2');
    fireEvent.click(screen.getByRole('button', { name: t.previous }));
    expect(screen.getByText('borrow')).toBeTruthy();
  });

  it('ne peut pas reculer avant le premier statut', () => {
    show();
    expect(screen.getByRole('button', { name: t.previous }).hasAttribute('disabled')).toBe(true);
  });

  it('se ferme après le dernier statut', () => {
    show(2);
    fireEvent.click(screen.getByRole('button', { name: t.next }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('se commande aussi aux flèches du clavier', () => {
    show();
    const dialog = screen.getByRole('dialog');
    fireEvent.keyDown(dialog, { key: 'ArrowRight' });
    expect(screen.getByText('lend')).toBeTruthy();
    fireEvent.keyDown(dialog, { key: 'ArrowLeft' });
    expect(screen.getByText('borrow')).toBeTruthy();
  });

  it('se ferme avec le bouton Fermer', () => {
    show();
    fireEvent.click(screen.getByRole('button', { name: 'Fermer' }));
    expect(onClose).toHaveBeenCalled();
  });

  it('occupe tout l’écran, sans marge sur les côtés', () => {
    show();
    const { className } = screen.getByRole('dialog');
    expect(className).toContain('w-screen');
    expect(className).toContain('h-dvh');
    expect(className).not.toContain('w-[calc');
  });

  it('se ferme en glissant vers le bas', () => {
    show();
    const dialog = screen.getByRole('dialog');
    fireEvent.pointerDown(dialog, { clientY: 100, pointerId: 1 });
    fireEvent.pointerMove(dialog, { clientY: 300, pointerId: 1 });
    fireEvent.pointerUp(dialog, { pointerId: 1 });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('propose de répondre sans quitter le statut', () => {
    show();
    const input = screen.getByRole('textbox', { name: t.reply.replace('{name}', 'Jade') });
    fireEvent.keyDown(input, { key: 'ArrowRight' });
    expect(screen.getByText('borrow')).toBeTruthy();
  });

  it('ne rend rien si le point de départ n’existe pas', () => {
    const { container } = render(
      <StatusViewer queue={queue} start={9} onClose={onClose} onSeen={onSeen} />,
    );
    expect(container.textContent).toBe('');
  });
});

describe('backgroundOf', () => {
  it('donne toujours la même couleur au même contact', () => {
    expect(backgroundOf('jade')).toBe(backgroundOf('jade'));
    expect(backgroundOf('jade')).toMatch(/^#[0-9A-F]{6}$/);
  });
});
