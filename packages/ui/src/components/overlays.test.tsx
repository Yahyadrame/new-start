import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '../test/a11y';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from './dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from './dropdown-menu';
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from './sheet';
import { Toaster, toast } from './toast';

// jsdom n'a pas matchMedia, que Vaul et Sonner interrogent.
beforeAll(() => {
  window.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
    onchange: null,
  })) as typeof window.matchMedia;
});
afterEach(cleanup);

describe('Dialog', () => {
  it('s’ouvre au clic, expose son titre et se ferme avec Fermer', async () => {
    render(
      <Dialog>
        <DialogTrigger>Ouvrir</DialogTrigger>
        <DialogContent>
          <DialogTitle>Quitter la série ?</DialogTitle>
          <DialogDescription>Ta progression est gardée.</DialogDescription>
        </DialogContent>
      </Dialog>,
    );
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByText('Ouvrir'));
    const dialog = screen.getByRole('dialog', { name: 'Quitter la série ?' });
    await expectNoA11yViolations(dialog);
    // La fenêtre et son voile passent devant l'en-tête et la barre du bas (z-10).
    expect(dialog.className).toContain('z-40');
    expect(dialog.previousElementSibling?.className).toContain('z-40');
    fireEvent.click(screen.getByRole('button', { name: 'Fermer' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('DropdownMenu', () => {
  it('s’ouvre au clavier, place le focus sur la première action et se ferme avec Échap', async () => {
    const select = vi.fn();
    render(
      <DropdownMenu>
        <DropdownMenuTrigger>Menu</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem onSelect={select}>Fond</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    const trigger = screen.getByRole('button', { name: 'Menu' });
    fireEvent.keyDown(trigger, { key: 'Enter' });
    const item = await screen.findByRole('menuitem', { name: 'Fond' });
    await waitFor(() => expect(document.activeElement).toBe(item));
    expect(item.className).toContain('min-h-11');
    await expectNoA11yViolations(screen.getByRole('menu'));
    fireEvent.keyDown(item, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
    fireEvent.keyDown(trigger, { key: 'Enter' });
    fireEvent.keyDown(await screen.findByRole('menuitem', { name: 'Fond' }), { key: 'Enter' });
    expect(select).toHaveBeenCalledOnce();
  });
});

describe('Sheet', () => {
  it('s’ouvre au clic avec son titre', async () => {
    render(
      <Sheet>
        <SheetTrigger>Options</SheetTrigger>
        <SheetContent>
          <SheetTitle>Options</SheetTitle>
          <SheetDescription>Choisis une action.</SheetDescription>
        </SheetContent>
      </Sheet>,
    );
    fireEvent.click(screen.getByText('Options'));
    const sheet = await screen.findByRole('dialog', { name: 'Options' });
    await expectNoA11yViolations(sheet);
    expect(sheet.className).toContain('z-40');
  });
});

describe('Toast', () => {
  it('affiche le message envoyé par toast()', async () => {
    render(<Toaster />);
    act(() => {
      toast('Message envoyé');
    });
    expect(await screen.findByText('Message envoyé')).toBeTruthy();
  });
});
