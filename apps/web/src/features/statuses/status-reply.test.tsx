import { STICKERS } from '@newstart/shared';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';

vi.mock('../../shared/auth/session', () => ({
  getSession: () => ({ accessToken: 'tok', user: { id: 'u1' } }),
  ensureSession: vi.fn().mockResolvedValue({ accessToken: 'tok' }),
}));
// La barre est testée chez elle : ici on vérifie seulement ce qu'elle déclenche.
vi.mock('../../shared/composer/composer', () => ({
  Composer: (p: {
    label: string;
    onSend: (text: string) => void;
    onSendSticker: (id: string) => void;
    onSendPhoto: (photo: Blob) => void;
    onSendVoice: (voice: Blob, seconds: number) => void;
  }) => (
    <div>
      <p>{p.label}</p>
      <button onClick={() => p.onSend('Love it')}>texte</button>
      <button onClick={() => p.onSendSticker(STICKERS[0]?.id ?? '')}>sticker</button>
      <button onClick={() => p.onSendPhoto(new Blob(['x'], { type: 'image/jpeg' }))}>photo</button>
      <button onClick={() => p.onSendVoice(new Blob(['x'], { type: 'audio/webm' }), 3)}>
        vocal
      </button>
    </div>
  ),
}));
const { StatusReply } = await import('./status-reply');

const t = fr.statuses;
const fetchMock = vi.fn();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
let answer = () => json({}, 201);
let conversations = [{ id: 'c1', agent: { slug: 'jade' } }];
const sends = () =>
  fetchMock.mock.calls.filter(([url]) => /\/c1\/(messages|media)/.test(String(url)));

const send = (kind: string) => {
  render(<StatusReply postId="p1" agent={{ slug: 'jade', name: 'Jade' }} />);
  fireEvent.click(screen.getByRole('button', { name: kind }));
};

beforeEach(() => {
  answer = () => json({}, 201);
  conversations = [{ id: 'c1', agent: { slug: 'jade' } }];
  fetchMock.mockImplementation(async (url: string) => {
    if (url === '/api/conversations') return json(conversations);
    if (url.includes('/c1/')) return answer();
    // Accords et état du micro.
    return json({ available: true, accepted: true, consent: true });
  });
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  cleanup();
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

describe('StatusReply', () => {
  it('envoie le texte avec le statut cité, sans lien vers la discussion', async () => {
    send('texte');
    expect((await screen.findByRole('status')).textContent).toBe(t.replySent);
    expect(screen.getByText(t.reply.replace('{name}', 'Jade'))).toBeTruthy();
    expect(screen.queryByRole('link')).toBeNull();
    expect(JSON.parse(sends()[0]?.[1].body)).toMatchObject({
      text: 'Love it',
      statusPostId: 'p1',
    });
  });

  it('ferme le clavier à l’envoi, comme sur WhatsApp', async () => {
    render(<StatusReply postId="p1" agent={{ slug: 'jade', name: 'Jade' }} />);
    const before = screen.getByRole('button', { name: 'texte' });
    before.focus();
    fireEvent.click(before);
    expect(document.activeElement).toBe(document.body);
    // La barre repart de zéro : le panneau des stickers se ferme aussi.
    expect(screen.getByRole('button', { name: 'texte' })).not.toBe(before);
    await screen.findByRole('status');
  });

  it('envoie un sticker', async () => {
    send('sticker');
    await screen.findByRole('status');
    expect(JSON.parse(sends()[0]?.[1].body)).toMatchObject({
      sticker: STICKERS[0]?.id,
      statusPostId: 'p1',
    });
  });

  it.each(['photo', 'vocal'])('envoie un fichier (%s) avec le statut cité', async (kind) => {
    send(kind);
    await screen.findByRole('status');
    expect(String(sends()[0]?.[0])).toMatch(/\/media\?.*statusPostId=p1/);
  });

  it('propose de réessayer avec le même identifiant après un échec', async () => {
    answer = () => json({}, 500);
    send('texte');
    expect((await screen.findByRole('alert')).textContent).toBe(t.replyFailed);
    answer = () => json({}, 201);
    fireEvent.click(screen.getByRole('button', { name: t.retry }));
    await screen.findByRole('status');
    const [first, second] = sends().map(([, init]) => JSON.parse(init.body).clientId);
    expect(second).toBe(first);
  });

  it('dit la limite du jour, sans proposer de réessayer', async () => {
    answer = () => json({ code: 'USAGE_LIMIT' }, 429);
    send('texte');
    expect((await screen.findByRole('alert')).textContent).toBe(
      fr.conversation.limitReached.replace('{name}', 'Jade'),
    );
    expect(screen.queryByRole('button', { name: t.retry })).toBeNull();
  });

  it('signale une discussion introuvable', async () => {
    conversations = [];
    send('texte');
    expect((await screen.findByRole('alert')).textContent).toBe(t.replyFailed);
  });
});
