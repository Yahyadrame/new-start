import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import type { ChatBackground } from '@newstart/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';

const ensureSession = vi.fn();
const saveChatBackground = vi.fn();
const replace = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace }) }));
vi.mock('../../shared/auth/session', () => ({ ensureSession }));
vi.mock('../../shared/chat-background/chat-background-api', () => ({ saveChatBackground }));
const { ConversationMenu } = await import('./conversation-menu');

const c = fr.conversation;
const names = fr.chatBackground.names;

/** L'écran garde le fond choisi : le menu le montre et le change. */
function Screen() {
  const [value, setValue] = useState<ChatBackground>('NONE');
  return <ConversationMenu value={value} onChange={setValue} />;
}

const trigger = () => screen.getByRole('button', { name: c.menu });
const choice = (name: string) => screen.getByRole('button', { name });
const pressed = (name: string) => choice(name).getAttribute('aria-pressed');

async function openPicker() {
  fireEvent.keyDown(trigger(), { key: 'Enter' });
  fireEvent.click(await screen.findByRole('menuitem', { name: fr.chatBackground.menuItem }));
  await screen.findByRole('dialog', { name: fr.chatBackground.menuItem });
}

beforeEach(() => {
  vi.clearAllMocks();
  ensureSession.mockResolvedValue({ accessToken: 'tok' });
  saveChatBackground.mockResolvedValue(undefined);
});
afterEach(cleanup);

describe('ConversationMenu', () => {
  it('a un bouton « ⋮ » d’au moins 44 px', () => {
    render(<Screen />);
    expect(trigger().className).toContain('size-11');
  });

  it('applique le fond choisi tout de suite et l’enregistre sur le compte', async () => {
    render(<Screen />);
    await openPicker();
    fireEvent.click(choice(names.WAVES));
    expect(pressed(names.WAVES)).toBe('true');
    await waitFor(() => expect(saveChatBackground).toHaveBeenCalledWith('tok', 'WAVES'));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('revient au fond précédent et le dit quand l’enregistrement échoue', async () => {
    saveChatBackground.mockRejectedValue(new Error('x'));
    render(<Screen />);
    await openPicker();
    fireEvent.click(choice(names.WAVES));
    expect((await screen.findByRole('alert')).textContent).toBe(fr.chatBackground.saveError);
    expect(pressed(names.NONE)).toBe('true');
  });

  it('renvoie à l’accueil quand la session a expiré', async () => {
    ensureSession.mockResolvedValue(null);
    render(<Screen />);
    await openPicker();
    fireEvent.click(choice(names.WAVES));
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/'));
    expect(saveChatBackground).not.toHaveBeenCalled();
  });

  it('rend le focus au bouton « ⋮ » à la fermeture', async () => {
    render(<Screen />);
    await openPicker();
    fireEvent.click(screen.getByRole('button', { name: 'Fermer' }));
    await waitFor(() => expect(document.activeElement).toBe(trigger()));
  });
});
