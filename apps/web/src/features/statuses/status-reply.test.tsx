import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';

vi.mock('../../shared/auth/session', () => ({
  ensureSession: vi.fn().mockResolvedValue({ accessToken: 'tok' }),
}));
const { StatusReply } = await import('./status-reply');

const t = fr.statuses;
const fetchMock = vi.fn();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const conversations = () => json([{ id: 'c1', agent: { slug: 'jade' } }]);

const write = (text: string) => {
  render(<StatusReply postId="p1" agent={{ slug: 'jade', name: 'Jade' }} />);
  const input = screen.getByRole('textbox', { name: t.reply.replace('{name}', 'Jade') });
  fireEvent.change(input, { target: { value: text } });
  fireEvent.click(screen.getByRole('button', { name: t.send }));
  return input as HTMLInputElement;
};

beforeEach(() => vi.stubGlobal('fetch', fetchMock));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

describe('StatusReply', () => {
  it('envoie la réponse avec le statut cité, sans quitter le statut', async () => {
    fetchMock.mockResolvedValueOnce(conversations()).mockResolvedValueOnce(json({}, 201));
    const input = write('  Love it ');
    expect((await screen.findByRole('status')).textContent).toContain(t.replySent);
    const [url, init] = fetchMock.mock.calls[1] ?? [];
    expect(url).toBe('/api/conversations/c1/messages');
    expect(JSON.parse(init.body)).toMatchObject({ text: 'Love it', statusPostId: 'p1' });
    expect(input.value).toBe('');
    expect(screen.getByRole('link', { name: t.openChat }).getAttribute('href')).toBe('/chats/jade');
  });

  it.each([
    [500, t.replyFailed],
    [429, fr.conversation.limitReached.replace('{name}', 'Jade')],
  ])('garde le texte et explique un refus %i', async (status, message) => {
    fetchMock.mockResolvedValueOnce(conversations()).mockResolvedValueOnce(json({}, status));
    const input = write('Hello');
    expect((await screen.findByRole('alert')).textContent).toBe(message);
    expect(input.value).toBe('Hello');
  });

  it('signale une discussion introuvable', async () => {
    fetchMock.mockResolvedValueOnce(json([]));
    write('Hello');
    expect((await screen.findByRole('alert')).textContent).toBe(t.replyFailed);
  });

  it('n’envoie pas un texte vide', () => {
    write('   ');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
