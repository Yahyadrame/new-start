import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';

const replace = vi.fn();
const ensureSession = vi.fn();
const listConversations = vi.fn();
const listMessages = vi.fn();
const sendMessage = vi.fn();
const sendMedia = vi.fn();
const compressImage = vi.fn();
const markConversationRead = vi.fn();
const addToNotebook = vi.fn();
const translateMessage = vi.fn();
const reactToMessage = vi.fn();
const getChatBackground = vi.fn();
const scrollIntoView = vi.fn();
const getVoiceConsent = vi.fn();
const getVoiceAvailability = vi.fn();
const getPhotoConsent = vi.fn();
const setPhotoConsent = vi.fn();
const recorder = vi.hoisted(() => ({ onClip: null as null | ((clip: unknown) => void) }));
const router = { replace };
vi.mock('next/navigation', () => ({ useRouter: () => router }));
vi.mock('../../shared/auth/session', () => ({
  ensureSession,
  getSession: () => ({ user: { id: 'u1' } }),
}));
const deleteMessage = vi.fn();
const editMessage = vi.fn();
vi.mock('./chats-api', () => ({
  deleteMessage,
  editMessage,
  getVoiceAvailability,
  listConversations,
  listMessages,
  sendMedia,
  sendMessage,
  markConversationRead,
  addToNotebook,
  translateMessage,
  reactToMessage,
}));
vi.mock('../../shared/chat-background/chat-background-api', () => ({ getChatBackground }));
vi.mock('../../shared/composer/media-api', () => ({ getVoiceAvailability }));
vi.mock('../../shared/composer/compress-image', () => ({ compressImage }));
// L'enregistreur a ses propres tests ; ici on lui fait rendre un vocal à la demande.
vi.mock('../../shared/composer/use-voice-recorder', async (original) => ({
  ...(await original<typeof import('../../shared/composer/use-voice-recorder')>()),
  useVoiceRecorder: (onClip: (clip: unknown) => void) => {
    recorder.onClip = onClip;
    const idle = { recording: false, seconds: 0, error: null };
    return { ...idle, start: vi.fn(), stop: vi.fn(), cancel: vi.fn() };
  },
}));
vi.mock('../../shared/voice-consent/voice-consent-api', () => ({
  getVoiceConsent,
  setVoiceConsent: vi.fn(),
  getPhotoConsent,
  setPhotoConsent,
  PHOTO_DECLINED_KEY: 'ns.photo-consent-declined',
}));
const { ConversationScreen } = await import('./conversation-screen');
const { CHATS_CHANGED } = await import('./chats-merge');

const jade = {
  id: 'c1',
  agent: {
    slug: 'jade',
    name: 'Jade',
    initials: 'J',
    roleFr: 'Amie du quotidien',
    category: 'Quotidien',
  },
  lastMessage: null,
  lastMessageAt: new Date().toISOString(),
  unreadCount: 0,
};

const msg = (id: string, author: 'USER' | 'AGENT', text: string) => ({
  id,
  author,
  text,
  translationFr: null,
  createdAt: '2026-11-20T10:00:00.000Z',
  correction: null,
  deleted: false,
});
// La bulle « en train d'écrire… » est testée à part : ici, seulement les messages.
const texts = () =>
  screen
    .getAllByRole('listitem')
    .map((li) => li.querySelector('p'))
    .filter((p) => p && p.getAttribute('role') !== 'status')
    .map((p) => p?.textContent);

beforeEach(() => {
  vi.clearAllMocks();
  ensureSession.mockResolvedValue({ accessToken: 'tok' });
  listConversations.mockResolvedValue([jade]);
  listMessages.mockResolvedValue({
    items: [msg('m2', 'AGENT', 'Second'), msg('m1', 'USER', 'First')],
    nextCursor: null,
  });
  markConversationRead.mockResolvedValue(undefined);
  getChatBackground.mockResolvedValue('NONE');
  getVoiceAvailability.mockReset().mockResolvedValue({ available: true });
  getPhotoConsent.mockReset().mockResolvedValue(true);
  setPhotoConsent.mockReset().mockResolvedValue(undefined);
  Element.prototype.scrollIntoView = scrollIntoView;
});

/** Simule l'appli mise en arrière-plan (autre onglet, téléphone verrouillé) puis revenue. */
const appVisibility = (state: 'visible' | 'hidden') => {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
  act(() => void document.dispatchEvent(new Event('visibilitychange')));
};

afterEach(() => {
  cleanup();
  Reflect.deleteProperty(document, 'visibilityState');
});

describe('ConversationScreen', () => {
  it('ouvre la fiche du contact depuis l’en-tête', async () => {
    render(<ConversationScreen agentSlug="jade" />);
    const link = await screen.findByRole('link', { name: /Jade/ });
    expect(link.getAttribute('href')).toBe('/chats/jade/profile');
  });

  it('pose le fond choisi derrière les messages', async () => {
    getChatBackground.mockResolvedValue('GRID');
    const { container } = render(<ConversationScreen agentSlug="jade" />);
    await screen.findByText('First');
    await waitFor(() => expect(container.querySelector('svg[aria-hidden] pattern')).not.toBeNull());
  });

  it('propose le menu « ⋮ » dans l’en-tête', async () => {
    render(<ConversationScreen agentSlug="jade" />);
    const menu = await screen.findByRole('button', { name: fr.conversation.menu });
    expect(menu.closest('header')).not.toBeNull();
  });

  it('reste sur le fond uni quand le fond ne se charge pas', async () => {
    getChatBackground.mockRejectedValue(new Error('x'));
    const { container } = render(<ConversationScreen agentSlug="jade" />);
    await screen.findByText('First');
    expect(container.querySelector('svg[aria-hidden] pattern')).toBeNull();
  });

  it('renvoie vers l’accueil sans session', async () => {
    ensureSession.mockResolvedValue(null);
    render(<ConversationScreen agentSlug="jade" />);
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/'));
  });

  it('montre l’en-tête du contact et un retour vers les discussions', async () => {
    render(<ConversationScreen agentSlug="jade" />);
    expect((await screen.findByRole('heading', { level: 1 })).textContent).toContain('Jade');
    expect(screen.getByText('Amie du quotidien')).toBeTruthy();
    expect(screen.getByRole('link', { name: fr.conversation.back }).getAttribute('href')).toBe(
      '/chats',
    );
  });

  it('garde l’en-tête fixe : aucun parent ne coupe le défilement avec overflow-x-hidden', async () => {
    render(<ConversationScreen agentSlug="jade" />);
    const heading = await screen.findByRole('heading', { level: 1 });
    const header = heading.closest('header');
    expect(header?.className).toContain('sticky top-0');
    expect(header?.parentElement?.className).not.toContain('overflow-x-hidden');
    expect(header?.parentElement?.className).toContain('overflow-x-clip');
  });

  it('place un séparateur de jour avant chaque nouvelle journée', async () => {
    listMessages.mockResolvedValue({
      items: [
        msg('m2', 'AGENT', 'Second'),
        { ...msg('m1', 'USER', 'First'), createdAt: '2026-11-19T10:00:00.000Z' },
      ],
      nextCursor: null,
    });
    render(<ConversationScreen agentSlug="jade" />);
    await screen.findByText('First');
    const separators = screen
      .getAllByRole('listitem')
      .filter((li) => li.className.includes('rounded-full'));
    expect(separators).toHaveLength(2);
  });

  it('cache la flèche de retour dès 1024 px, où la liste reste à gauche', async () => {
    render(<ConversationScreen agentSlug="jade" />);
    const back = await screen.findByRole('link', { name: fr.conversation.back });
    expect(back.className).toContain('lg:hidden');
  });

  it('aligne l’en-tête sur 64 px comme celui de la liste sur ordinateur', async () => {
    render(<ConversationScreen agentSlug="jade" />);
    await screen.findByRole('link', { name: fr.conversation.back });
    expect(screen.getByRole('banner').className).toContain('lg:h-16');
  });

  it('signale un contact inconnu', async () => {
    render(<ConversationScreen agentSlug="nobody" />);
    expect(await screen.findByText(fr.conversation.notFound)).toBeTruthy();
  });

  it('signale une erreur de chargement', async () => {
    listConversations.mockRejectedValue(new Error('x'));
    render(<ConversationScreen agentSlug="jade" />);
    expect((await screen.findByRole('alert')).textContent).toContain(fr.chats.error);
  });

  it('montre les messages du plus ancien au plus récent et descend au dernier', async () => {
    render(<ConversationScreen agentSlug="jade" />);
    await screen.findByRole('list', { name: fr.conversation.messagesLabel });
    expect(texts()).toEqual(['First', 'Second']);
    expect(listMessages).toHaveBeenCalledWith('tok', 'c1');
    expect(screen.queryByRole('button', { name: fr.conversation.older })).toBeNull();
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalledTimes(1));
  });

  it('garde les derniers messages visibles quand le clavier réduit la zone visible', async () => {
    const viewport = new EventTarget();
    Object.defineProperty(window, 'visualViewport', { value: viewport, configurable: true });
    render(<ConversationScreen agentSlug="jade" />);
    const field = await screen.findByLabelText(fr.conversation.composerLabel);
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalledTimes(1));
    viewport.dispatchEvent(new Event('resize'));
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    field.focus();
    viewport.dispatchEvent(new Event('resize'));
    expect(scrollIntoView).toHaveBeenLastCalledWith({ block: 'end' });
    expect(scrollIntoView).toHaveBeenCalledTimes(2);
    Object.defineProperty(window, 'visualViewport', { value: undefined, configurable: true });
  });

  it('supprime un message et le remplace par « Message supprimé »', async () => {
    deleteMessage.mockResolvedValue(undefined);
    render(<ConversationScreen agentSlug="jade" />);
    await screen.findByText('First');
    const trigger = screen.getAllByRole('button', { name: fr.conversation.messageActions })[0];
    if (!trigger) throw new Error('menu absent');
    fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false });
    fireEvent.click(trigger);
    fireEvent.click(await screen.findByRole('button', { name: fr.conversation.delete }));
    fireEvent.click(screen.getByRole('button', { name: fr.conversation.deleteConfirm }));
    expect(await screen.findByText(fr.conversation.deleted)).toBeTruthy();
    expect(deleteMessage).toHaveBeenCalledWith('tok', 'm1');
    expect(screen.queryByText('First')).toBeNull();
  });

  it('dit quand la conversation est vide', async () => {
    listMessages.mockResolvedValue({ items: [], nextCursor: null });
    render(<ConversationScreen agentSlug="jade" />);
    expect(await screen.findByText(fr.conversation.empty)).toBeTruthy();
  });

  it('charge les messages plus anciens au-dessus, sans redescendre', async () => {
    listMessages
      .mockResolvedValueOnce({ items: [msg('m2', 'AGENT', 'Second')], nextCursor: 'cur1' })
      .mockResolvedValueOnce({ items: [msg('m1', 'USER', 'First')], nextCursor: null });
    render(<ConversationScreen agentSlug="jade" />);
    fireEvent.click(await screen.findByRole('button', { name: fr.conversation.older }));
    await waitFor(() => expect(texts()).toEqual(['First', 'Second']));
    expect(listMessages).toHaveBeenLastCalledWith('tok', 'c1', 'cur1');
    expect(screen.queryByRole('button', { name: fr.conversation.older })).toBeNull();
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
  });

  it('signale l’échec du chargement des messages plus anciens et garde ce qui est affiché', async () => {
    listMessages
      .mockResolvedValueOnce({ items: [msg('m2', 'AGENT', 'Second')], nextCursor: 'cur1' })
      .mockRejectedValueOnce(new Error('x'));
    render(<ConversationScreen agentSlug="jade" />);
    fireEvent.click(await screen.findByRole('button', { name: fr.conversation.older }));
    expect((await screen.findByRole('alert')).textContent).toBe(fr.conversation.olderError);
    expect(texts()).toEqual(['Second']);
  });

  it('propose de réessayer quand l’historique ne charge pas', async () => {
    listMessages.mockRejectedValueOnce(new Error('x'));
    render(<ConversationScreen agentSlug="jade" />);
    expect((await screen.findByRole('alert')).textContent).toContain(fr.conversation.messagesError);
    fireEvent.click(screen.getByRole('button', { name: fr.conversation.retry }));
    await screen.findByRole('list', { name: fr.conversation.messagesLabel });
    expect(screen.queryByRole('alert')).toBeNull();
  });

  describe('envoi', () => {
    const write = async (text: string) => {
      const field = await screen.findByLabelText(fr.conversation.composerLabel);
      fireEvent.change(field, { target: { value: text } });
      fireEvent.submit(field.closest('form') as HTMLFormElement);
    };

    it('montre le message en cours d’envoi, puis le message enregistré', async () => {
      let resolve: (m: unknown) => void = () => undefined;
      sendMessage.mockReturnValue(new Promise((r) => (resolve = r)));
      render(<ConversationScreen agentSlug="jade" />);
      await write('Hello');
      expect(screen.getByRole('status').textContent).toBe(fr.conversation.sending);
      const [, call] = [0, sendMessage.mock.calls[0]];
      expect(call?.slice(0, 2)).toEqual(['tok', 'c1']);
      expect(call?.[2]).toMatchObject({ text: 'Hello' });
      expect(call?.[2].clientId).toMatch(/^[0-9a-f-]{36}$/);
      resolve(msg('m3', 'USER', 'Hello'));
      await waitFor(() => expect(screen.queryByText(fr.conversation.sending)).toBeNull());
      expect(texts()).toEqual(['First', 'Second', 'Hello']);
    });

    it('répond en citant : la bande au-dessus du champ, puis replyToId à l’envoi', async () => {
      sendMessage.mockResolvedValue(msg('m3', 'USER', 'Yes'));
      render(<ConversationScreen agentSlug="jade" />);
      await screen.findByText('First');
      const trigger = screen.getAllByRole('button', { name: fr.conversation.messageActions })[0];
      fireEvent.pointerDown(trigger as HTMLElement, { button: 0, ctrlKey: false });
      fireEvent.click(trigger as HTMLElement);
      fireEvent.click(await screen.findByRole('button', { name: fr.conversation.reply }));
      expect(screen.getByText(/Réponse à/)).toBeTruthy();
      await write('Yes');
      expect(sendMessage.mock.calls[0]?.[2]).toMatchObject({ text: 'Yes', replyToId: 'm1' });
      expect(screen.queryByText(/Réponse à/)).toBeNull();
    });

    it('transfère un message vers une autre conversation, marqué « transféré »', async () => {
      const lea = { ...jade, id: 'c2', agent: { ...jade.agent, slug: 'lea', name: 'Léa' } };
      listConversations.mockResolvedValue([jade, lea]);
      sendMessage.mockResolvedValue(msg('x', 'USER', 'First'));
      render(<ConversationScreen agentSlug="jade" />);
      await screen.findByText('First');
      const trigger = screen.getAllByRole('button', { name: fr.conversation.messageActions })[0];
      fireEvent.pointerDown(trigger as HTMLElement, { button: 0, ctrlKey: false });
      fireEvent.click(trigger as HTMLElement);
      fireEvent.click(await screen.findByRole('button', { name: fr.conversation.forwardAction }));
      expect(await screen.findByText(fr.conversation.forward.title)).toBeTruthy();
      expect(screen.queryByRole('checkbox', { name: /Jade/ })).toBeNull();
      fireEvent.click(await screen.findByRole('checkbox', { name: /Léa/ }));
      fireEvent.click(screen.getByRole('button', { name: /^Transférer/ }));
      await waitFor(() => expect(screen.queryByText(fr.conversation.forward.title)).toBeNull());
      expect(sendMessage).toHaveBeenCalledWith(
        'tok',
        'c2',
        expect.objectContaining({ text: 'First', forwarded: true }),
      );
    });

    it('transfère une photo par son message d’origine, et la nomme', async () => {
      const lea = { ...jade, id: 'c2', agent: { ...jade.agent, slug: 'lea', name: 'Léa' } };
      listConversations.mockResolvedValue([jade, lea]);
      const media = { kind: 'IMAGE', url: 'https://files.test/a.jpg', seconds: null };
      listMessages.mockResolvedValue({
        items: [{ ...msg('m1', 'USER', ''), media }],
        nextCursor: null,
      });
      sendMessage.mockResolvedValue(msg('x', 'USER', ''));
      render(<ConversationScreen agentSlug="jade" />);
      const open = async (action: string) => {
        const trigger = await screen.findByRole('button', {
          name: fr.conversation.messageActions,
        });
        fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false });
        fireEvent.click(trigger);
        fireEvent.click(await screen.findByRole('button', { name: action }));
      };
      await open(fr.conversation.reply);
      expect(screen.getByText(fr.conversation.photo)).toBeTruthy();
      fireEvent.click(screen.getByRole('button', { name: fr.conversation.replyCancel }));
      await open(fr.conversation.forwardAction);
      expect(await screen.findByText(fr.conversation.photo)).toBeTruthy();
      fireEvent.click(await screen.findByRole('checkbox', { name: /Léa/ }));
      fireEvent.click(screen.getByRole('button', { name: /^Transférer/ }));
      await waitFor(() => expect(sendMessage).toHaveBeenCalled());
      expect(sendMessage.mock.calls[0]?.[2]).toEqual({
        clientId: expect.any(String),
        text: '',
        mediaFromId: 'm1',
      });
    });

    it('relit l’état du micro après le transfert d’un vocal, qui compte dans la limite', async () => {
      const lea = { ...jade, id: 'c2', agent: { ...jade.agent, slug: 'lea', name: 'Léa' } };
      listConversations.mockResolvedValue([jade, lea]);
      const media = { kind: 'AUDIO', url: 'https://files.test/a.webm', seconds: 4 };
      listMessages.mockResolvedValue({
        items: [{ ...msg('m1', 'USER', 'Hi'), media }],
        nextCursor: null,
      });
      sendMessage.mockResolvedValue(msg('x', 'USER', 'Hi'));
      render(<ConversationScreen agentSlug="jade" />);
      const trigger = await screen.findByRole('button', { name: fr.conversation.messageActions });
      fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false });
      fireEvent.click(trigger);
      fireEvent.click(await screen.findByRole('button', { name: fr.conversation.forwardAction }));
      fireEvent.click(await screen.findByRole('checkbox', { name: /Léa/ }));
      fireEvent.click(screen.getByRole('button', { name: /^Transférer/ }));
      await waitFor(() => expect(getVoiceAvailability).toHaveBeenCalledTimes(2));
    });

    it('transfère un sticker comme sticker', async () => {
      const lea = { ...jade, id: 'c2', agent: { ...jade.agent, slug: 'lea', name: 'Léa' } };
      listConversations.mockResolvedValue([jade, lea]);
      listMessages.mockResolvedValue({
        items: [{ ...msg('m1', 'AGENT', 'Thanks!'), sticker: 'thanks' }],
        nextCursor: null,
      });
      sendMessage.mockResolvedValue(msg('x', 'USER', 'Thanks!'));
      render(<ConversationScreen agentSlug="jade" />);
      const trigger = await screen.findByRole('button', { name: fr.conversation.messageActions });
      fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false });
      fireEvent.click(trigger);
      fireEvent.click(await screen.findByRole('button', { name: fr.conversation.forwardAction }));
      fireEvent.click(await screen.findByRole('checkbox', { name: /Léa/ }));
      fireEvent.click(screen.getByRole('button', { name: /^Transférer/ }));
      await waitFor(() =>
        expect(sendMessage).toHaveBeenCalledWith(
          'tok',
          'c2',
          expect.objectContaining({ sticker: 'thanks', forwarded: true }),
        ),
      );
    });

    it('envoie un sticker avec son identifiant et l’affiche', async () => {
      sendMessage.mockResolvedValue({ ...msg('m9', 'USER', 'Thanks!'), sticker: 'thanks' });
      render(<ConversationScreen agentSlug="jade" />);
      await screen.findByText('First');
      const open = screen.getByRole('button', { name: fr.conversation.stickers });
      fireEvent.pointerDown(open, { button: 0, ctrlKey: false });
      fireEvent.click(open);
      fireEvent.click(
        await screen.findByRole('button', {
          name: fr.conversation.stickerSend.replace('{text}', 'Thanks!'),
        }),
      );
      expect(sendMessage).toHaveBeenCalledWith(
        'tok',
        expect.any(String),
        expect.objectContaining({ text: 'Thanks!', sticker: 'thanks' }),
      );
      expect(await screen.findByRole('img', { name: 'Thanks!' })).toBeTruthy();
    });

    it('pose une réaction : la pastille apparaît sous la bulle', async () => {
      reactToMessage.mockResolvedValue({ ...msg('m1', 'USER', 'First'), reaction: '🙏' });
      render(<ConversationScreen agentSlug="jade" />);
      await screen.findByText('First');
      const trigger = screen.getAllByRole('button', { name: fr.conversation.messageActions })[0];
      fireEvent.pointerDown(trigger as HTMLElement, { button: 0, ctrlKey: false });
      fireEvent.click(trigger as HTMLElement);
      fireEvent.click(
        await screen.findByRole('button', {
          name: fr.conversation.reactWith.replace('{emoji}', '🙏'),
        }),
      );
      expect(reactToMessage).toHaveBeenCalledWith('tok', 'm1', '🙏');
      expect(
        await screen.findByRole('img', {
          name: fr.conversation.yourReaction.replace('{emoji}', '🙏'),
        }),
      ).toBeTruthy();
    });

    it('garde la bulle telle quelle quand la réaction n’est pas enregistrée', async () => {
      reactToMessage.mockRejectedValue(new Error('réseau'));
      render(<ConversationScreen agentSlug="jade" />);
      await screen.findByText('First');
      const trigger = screen.getAllByRole('button', { name: fr.conversation.messageActions })[0];
      fireEvent.pointerDown(trigger as HTMLElement, { button: 0, ctrlKey: false });
      fireEvent.click(trigger as HTMLElement);
      fireEvent.click(
        await screen.findByRole('button', {
          name: fr.conversation.reactWith.replace('{emoji}', '😂'),
        }),
      );
      await waitFor(() => expect(reactToMessage).toHaveBeenCalled());
      expect(screen.queryByRole('img', { name: /Ta réaction/ })).toBeNull();
    });

    const startEdit = async () => {
      const trigger = screen.getAllByRole('button', { name: fr.conversation.messageActions })[0];
      fireEvent.pointerDown(trigger as HTMLElement, { button: 0, ctrlKey: false });
      fireEvent.click(trigger as HTMLElement);
      fireEvent.click(await screen.findByRole('button', { name: fr.conversation.edit }));
    };

    it('modifie un message : le champ reprend le texte, la bulle passe à « modifié »', async () => {
      editMessage.mockResolvedValue({ ...msg('m1', 'USER', 'First!'), edited: true });
      render(<ConversationScreen agentSlug="jade" />);
      await screen.findByText('First');
      await startEdit();
      const field = screen.getByLabelText(fr.conversation.composerLabel) as HTMLTextAreaElement;
      expect(field.value).toBe('First');
      await write('First!');
      expect(editMessage).toHaveBeenCalledWith('tok', 'm1', 'First!');
      expect(await screen.findByText('First!')).toBeTruthy();
      expect(screen.getByText(fr.conversation.edited)).toBeTruthy();
      expect(sendMessage).not.toHaveBeenCalled();
      expect(screen.queryByText(fr.conversation.editing)).toBeNull();
    });

    it('n’appelle pas l’API quand le texte n’a pas changé', async () => {
      render(<ConversationScreen agentSlug="jade" />);
      await screen.findByText('First');
      await startEdit();
      await write('First');
      expect(editMessage).not.toHaveBeenCalled();
      await waitFor(() => expect(screen.queryByText(fr.conversation.editing)).toBeNull());
    });

    it('garde la modification en cours et le dit quand l’enregistrement échoue', async () => {
      editMessage.mockRejectedValue(new Error('réseau'));
      render(<ConversationScreen agentSlug="jade" />);
      await screen.findByText('First');
      await startEdit();
      await write('First!');
      expect(await screen.findByText(fr.conversation.editFailed)).toBeTruthy();
      expect(screen.getByText(fr.conversation.editing)).toBeTruthy();
      fireEvent.click(screen.getByRole('button', { name: fr.conversation.editCancel }));
      expect(screen.queryByText(fr.conversation.editFailed)).toBeNull();
    });

    it('relit les messages pour montrer la nouvelle correction', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      try {
        editMessage.mockResolvedValue({ ...msg('m1', 'USER', 'First!'), edited: true });
        render(<ConversationScreen agentSlug="jade" />);
        await screen.findByText('First');
        await startEdit();
        listMessages.mockResolvedValue({
          items: [
            {
              ...msg('m1', 'USER', 'First!'),
              edited: true,
              correction: { better: 'First one!', whyFr: 'Plus naturel' },
            },
          ],
          nextCursor: null,
        });
        await write('First!');
        await screen.findByText('First!');
        await vi.advanceTimersByTimeAsync(3100);
        expect(await screen.findByText('First one!')).toBeTruthy();
      } finally {
        vi.useRealTimers();
      }
    });

    it('abandonne la réponse avec le bouton d’annulation', async () => {
      render(<ConversationScreen agentSlug="jade" />);
      await screen.findByText('First');
      const trigger = screen.getAllByRole('button', { name: fr.conversation.messageActions })[0];
      fireEvent.pointerDown(trigger as HTMLElement, { button: 0, ctrlKey: false });
      fireEvent.click(trigger as HTMLElement);
      fireEvent.click(await screen.findByRole('button', { name: fr.conversation.reply }));
      fireEvent.click(screen.getByRole('button', { name: fr.conversation.replyCancel }));
      expect(screen.queryByText(/Réponse à/)).toBeNull();
    });

    it('affiche un message doux à la limite du jour, sans proposer de réessayer', async () => {
      sendMessage.mockRejectedValue(
        Object.assign(new Error('limite'), { status: 429, code: 'USAGE_LIMIT' }),
      );
      render(<ConversationScreen agentSlug="jade" />);
      await write('Hello');
      expect(
        await screen.findByText("Tu as bien pratiqué aujourd'hui. Reviens demain, Jade t'attend."),
      ).toBeTruthy();
      expect(screen.queryByRole('button', { name: fr.conversation.sendFailed })).toBeNull();
      expect(texts()).toEqual(['First', 'Second']);
    });

    it('demande l’accord vocal au micro, avec le nom du contact', async () => {
      getVoiceConsent.mockResolvedValue(false);
      render(<ConversationScreen agentSlug="jade" />);
      await screen.findByText('First');
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: fr.conversation.record }));
      });
      const t = fr.conversation.voiceConsent;
      expect(screen.getByRole('dialog', { name: t.title })).toBeTruthy();
      expect(screen.getByText(t.body.replace('{name}', 'Jade'))).toBeTruthy();
      expect(getVoiceConsent).toHaveBeenCalledWith('tok');
    });

    describe('photos', () => {
      const small = new Blob(['j'], { type: 'image/jpeg' });
      const refused = (code: string) => Object.assign(new Error(code), { code });
      const sendPhoto = async () => {
        await act(async () => {
          fireEvent.change(screen.getByTestId('photo-input'), {
            target: { files: [new File(['x'], 'plage.png', { type: 'image/png' })] },
          });
        });
        fireEvent.click(screen.getByRole('button', { name: fr.conversation.send }));
      };

      beforeEach(async () => {
        URL.createObjectURL = vi.fn(() => 'blob:photo');
        URL.revokeObjectURL = vi.fn();
        compressImage.mockResolvedValue(small);
        render(<ConversationScreen agentSlug="jade" />);
        await screen.findByText('First');
      });

      it('envoie la photo réduite et montre le message rendu par l’API', async () => {
        sendMedia.mockResolvedValue({
          ...msg('m3', 'USER', ''),
          media: { kind: 'IMAGE', url: 'https://files.test/p.jpg', seconds: null },
        });
        await sendPhoto();
        const shown = await screen.findByRole('img', { name: fr.conversation.photoSent });
        expect(shown.getAttribute('src')).toBe('https://files.test/p.jpg');
        expect(sendMedia).toHaveBeenCalledWith('tok', 'c1', expect.any(String), small);
        expect(sendMessage).not.toHaveBeenCalled();
        expect(screen.queryByRole('img', { name: fr.conversation.photo })).toBeNull();
      });

      it.each([
        ['USAGE_LIMIT', fr.conversation.photoLimit],
        ['MEDIA_UNAVAILABLE', fr.conversation.photoSendUnavailable],
      ])('explique le refus %s, sans proposer de réessayer', async (code, text) => {
        sendMedia.mockRejectedValue(refused(code));
        await sendPhoto();
        expect(await screen.findByText(text)).toBeTruthy();
        expect(screen.queryByRole('button', { name: fr.conversation.sendFailed })).toBeNull();
        expect(screen.queryByRole('img', { name: fr.conversation.photo })).toBeNull();
      });

      it('retire l’explication dès qu’un message repart', async () => {
        sendMedia.mockRejectedValue(refused('USAGE_LIMIT'));
        sendMessage.mockResolvedValue(msg('m3', 'USER', 'Hello'));
        await sendPhoto();
        await screen.findByText(fr.conversation.photoLimit);
        await write('Hello');
        await waitFor(() => expect(screen.queryByText(fr.conversation.photoLimit)).toBeNull());
      });

      it('montre la photo en attente et ne l’envoie qu’après le choix sur sa lecture', async () => {
        getPhotoConsent.mockResolvedValue(false);
        sendMedia.mockResolvedValue(msg('m3', 'USER', 'Envoyée'));
        await sendPhoto();
        const t = fr.conversation.photoConsent;
        expect(await screen.findByRole('dialog', { name: t.title })).toBeTruthy();
        expect(screen.getByRole('img', { name: fr.conversation.photo, hidden: true })).toBeTruthy();
        expect(sendMedia).not.toHaveBeenCalled();
        await act(async () => {
          fireEvent.click(screen.getByRole('button', { name: t.accept }));
        });
        await screen.findByText('Envoyée');
        expect(setPhotoConsent).toHaveBeenCalledWith('tok', true);
        expect(sendMedia).toHaveBeenCalledWith('tok', 'c1', expect.any(String), small);
      });

      it('envoie la photo quand l’accord ne se lit pas', async () => {
        getPhotoConsent.mockRejectedValue(new Error('réseau'));
        sendMedia.mockResolvedValue(msg('m3', 'USER', 'Envoyée'));
        await sendPhoto();
        await screen.findByText('Envoyée');
        expect(screen.queryByRole('dialog')).toBeNull();
      });

      it('réessaie la même photo avec le même clientId après un échec réseau', async () => {
        sendMedia.mockRejectedValueOnce(new Error('réseau'));
        sendMedia.mockResolvedValueOnce(msg('m3', 'USER', 'Envoyée'));
        await sendPhoto();
        fireEvent.click(await screen.findByRole('button', { name: fr.conversation.sendFailed }));
        await screen.findByText('Envoyée');
        expect(sendMedia).toHaveBeenCalledTimes(2);
        expect(sendMedia.mock.calls[1]).toEqual(sendMedia.mock.calls[0]);
      });
    });

    describe('vocaux', () => {
      const clip = { blob: new Blob(['v'], { type: 'audio/webm' }), url: 'blob:vocal', seconds: 4 };
      const refused = (code: string) => Object.assign(new Error(code), { code });
      const sendVoice = async () => {
        act(() => recorder.onClip?.(clip));
        await act(async () => {
          fireEvent.click(screen.getByRole('button', { name: fr.conversation.send }));
        });
      };
      const tapMic = () =>
        act(async () => {
          fireEvent.click(screen.getByRole('button', { name: fr.conversation.record }));
        });

      beforeEach(async () => {
        URL.revokeObjectURL = vi.fn();
        getVoiceConsent.mockReset().mockResolvedValue(true);
        render(<ConversationScreen agentSlug="jade" />);
        await screen.findByText('First');
      });

      it('envoie le vocal avec sa durée et montre le message rendu par l’API', async () => {
        sendMedia.mockResolvedValue(msg('m3', 'USER', 'I went to the beach'));
        await sendVoice();
        expect(await screen.findByText('I went to the beach')).toBeTruthy();
        expect(sendMedia).toHaveBeenCalledWith('tok', 'c1', expect.any(String), clip.blob, 4);
        expect(sendMessage).not.toHaveBeenCalled();
      });

      it.each([
        ['USAGE_LIMIT', fr.conversation.voiceLimit],
        ['VOICE_CONSENT_REQUIRED', fr.conversation.voiceConsentRequired],
      ])('explique le refus %s, sans proposer de réessayer', async (code, text) => {
        sendMedia.mockRejectedValue(refused(code));
        await sendVoice();
        expect(await screen.findByText(text)).toBeTruthy();
        expect(screen.queryByRole('button', { name: fr.conversation.sendFailed })).toBeNull();
      });

      it.each(['VOICE_UNAVAILABLE', 'MEDIA_UNAVAILABLE'])(
        'explique la panne %s et garde le vocal pour un nouvel essai',
        async (code) => {
          sendMedia.mockRejectedValueOnce(refused(code));
          sendMedia.mockResolvedValueOnce(msg('m3', 'USER', 'Reparti'));
          await sendVoice();
          expect(await screen.findByText(fr.conversation.voiceSendUnavailable)).toBeTruthy();
          fireEvent.click(screen.getByRole('button', { name: fr.conversation.sendFailed }));
          await screen.findByText('Reparti');
          expect(sendMedia.mock.calls[1]).toEqual(sendMedia.mock.calls[0]);
          expect(screen.queryByText(fr.conversation.voiceSendUnavailable)).toBeNull();
        },
      );

      it('grise le micro quand l’API le dit indisponible après un vocal', async () => {
        expect(getVoiceAvailability).toHaveBeenCalledTimes(1);
        getVoiceAvailability.mockResolvedValue({ available: false, reason: 'quota' });
        sendMedia.mockResolvedValue(msg('m3', 'USER', 'Le dernier du jour'));
        await sendVoice();
        await tapMic();
        expect(screen.getByText(fr.conversation.micBlocked.quota)).toBeTruthy();
      });

      it('relit l’état du micro après un vocal refusé, pas après un texte', async () => {
        sendMessage.mockResolvedValue(msg('m3', 'USER', 'Hi'));
        fireEvent.change(screen.getByLabelText(fr.conversation.composerLabel), {
          target: { value: 'Hi' },
        });
        await act(async () => {
          fireEvent.click(screen.getByRole('button', { name: fr.conversation.send }));
        });
        expect(getVoiceAvailability).toHaveBeenCalledTimes(1);
        sendMedia.mockRejectedValue(refused('USAGE_LIMIT'));
        await sendVoice();
        expect(getVoiceAvailability).toHaveBeenCalledTimes(2);
      });

      it('revérifie l’accord au micro quand l’API dit qu’il manque', async () => {
        await tapMic();
        await tapMic();
        expect(getVoiceConsent).toHaveBeenCalledTimes(1);
        sendMedia.mockRejectedValue(refused('VOICE_CONSENT_REQUIRED'));
        await sendVoice();
        await tapMic();
        expect(getVoiceConsent).toHaveBeenCalledTimes(2);
      });

      it('réessaie le même vocal avec le même clientId après un échec réseau', async () => {
        sendMedia.mockRejectedValueOnce(new Error('réseau'));
        sendMedia.mockResolvedValueOnce(msg('m3', 'USER', 'Envoyé'));
        await sendVoice();
        fireEvent.click(await screen.findByRole('button', { name: fr.conversation.sendFailed }));
        await screen.findByText('Envoyé');
        expect(sendMedia.mock.calls[1]).toEqual(sendMedia.mock.calls[0]);
      });
    });

    it('propose de réessayer, sans « reviens demain », quand la limite de débit joue (429 RATE_LIMITED)', async () => {
      sendMessage.mockRejectedValue(
        Object.assign(new Error('débit'), { status: 429, code: 'RATE_LIMITED' }),
      );
      render(<ConversationScreen agentSlug="jade" />);
      await write('Hello');
      expect(await screen.findByRole('button', { name: fr.conversation.sendFailed })).toBeTruthy();
      expect(screen.queryByText(/Reviens demain/)).toBeNull();
    });

    it('propose de réessayer avec le même clientId quand le message n’est pas parti', async () => {
      sendMessage
        .mockRejectedValueOnce(new Error('réseau'))
        .mockResolvedValueOnce(msg('m3', 'USER', 'Hello'));
      render(<ConversationScreen agentSlug="jade" />);
      await write('Hello');
      fireEvent.click(await screen.findByRole('button', { name: fr.conversation.sendFailed }));
      await waitFor(() => expect(texts()).toEqual(['First', 'Second', 'Hello']));
      expect(screen.queryByRole('button', { name: fr.conversation.sendFailed })).toBeNull();
      expect(sendMessage).toHaveBeenCalledTimes(2);
      expect(sendMessage.mock.calls[1]?.[2]).toEqual(sendMessage.mock.calls[0]?.[2]);
    });

    it('descend au message envoyé', async () => {
      sendMessage.mockResolvedValue(msg('m3', 'USER', 'Hello'));
      render(<ConversationScreen agentSlug="jade" />);
      await write('Hello');
      await waitFor(() => expect(scrollIntoView.mock.calls.length).toBeGreaterThan(1));
    });
  });
  describe('carnet', () => {
    it('garde la correction du message avec le jeton de la session', async () => {
      addToNotebook.mockResolvedValue(undefined);
      listMessages.mockResolvedValue({
        items: [
          {
            ...msg('m7', 'USER', 'I go home'),
            correction: { better: 'I went home', whyFr: null },
          },
        ],
        nextCursor: null,
      });
      render(<ConversationScreen agentSlug="jade" />);
      fireEvent.click(await screen.findByRole('button', { name: fr.conversation.addToNotebook }));
      await waitFor(() => expect(addToNotebook).toHaveBeenCalledWith('tok', 'm7'));
    });
  });
  describe('conversation lue', () => {
    it('la marque lue à l’ouverture quand des messages ne sont pas lus', async () => {
      listConversations.mockResolvedValue([{ ...jade, unreadCount: 2 }]);
      render(<ConversationScreen agentSlug="jade" />);
      await screen.findByText('Second');
      expect(markConversationRead).toHaveBeenCalledWith('tok', 'c1');
    });

    it('ne fait aucun appel quand tout est déjà lu', async () => {
      render(<ConversationScreen agentSlug="jade" />);
      await screen.findByText('Second');
      expect(markConversationRead).not.toHaveBeenCalled();
    });

    it('prévient la liste des discussions une fois la conversation marquée lue', async () => {
      const changed = vi.fn();
      window.addEventListener(CHATS_CHANGED, changed);
      listConversations.mockResolvedValue([{ ...jade, unreadCount: 2 }]);
      render(<ConversationScreen agentSlug="jade" />);
      await waitFor(() => expect(changed).toHaveBeenCalled());
      window.removeEventListener(CHATS_CHANGED, changed);
    });

    it('attend que la personne regarde l’écran avant de marquer lue', async () => {
      appVisibility('hidden');
      listConversations.mockResolvedValue([{ ...jade, unreadCount: 2 }]);
      render(<ConversationScreen agentSlug="jade" />);
      await screen.findByText('Second');
      expect(markConversationRead).not.toHaveBeenCalled();
      appVisibility('visible');
      expect(markConversationRead).toHaveBeenCalledTimes(1);
      appVisibility('visible');
      expect(markConversationRead).toHaveBeenCalledTimes(1);
    });

    it('garde l’écran quand l’appel échoue', async () => {
      listConversations.mockResolvedValue([{ ...jade, unreadCount: 1 }]);
      markConversationRead.mockRejectedValue(new Error('x'));
      render(<ConversationScreen agentSlug="jade" />);
      expect(await screen.findByText('Second')).toBeTruthy();
      expect(screen.queryByText(fr.conversation.messagesError)).toBeNull();
    });
  });

  describe('réponse du contact', () => {
    const write = async (text: string) => {
      const field = await screen.findByLabelText(fr.conversation.composerLabel);
      fireEvent.change(field, { target: { value: text } });
      fireEvent.submit(field.closest('form') as HTMLFormElement);
    };
    const typing = fr.conversation.typing.replace('{name}', 'Jade');
    const sent = { ...msg('m3', 'USER', 'Hello'), createdAt: '2026-11-20T10:01:00.000Z' };
    const reply = { ...msg('m4', 'AGENT', 'Hi there'), createdAt: '2026-11-20T10:01:03.000Z' };
    const corrected = { ...sent, correction: { better: 'Hello!', whyFr: 'Plus naturel' } };
    const tick = (ms: number) =>
      act(async () => {
        await vi.advanceTimersByTimeAsync(ms);
      });

    // Seuls les intervalles sont simulés : waitFor et findBy continuent de fonctionner.
    beforeEach(() => vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] }));
    afterEach(() => vi.useRealTimers());

    const sendHello = async () => {
      sendMessage.mockResolvedValue(sent);
      render(<ConversationScreen agentSlug="jade" />);
      await write('Hello');
      await screen.findByText(typing);
      listMessages.mockClear();
    };

    it('montre « en train d’écrire… » après l’envoi, puis la réponse et la correction', async () => {
      await sendHello();
      listMessages.mockResolvedValue({ items: [reply, corrected], nextCursor: null });
      await tick(2000);
      await waitFor(() => expect(screen.queryByText(typing)).toBeNull());
      expect(screen.getByText('Hi there')).toBeTruthy();
      expect(screen.getByText('Hello!')).toBeTruthy();
      expect(screen.getAllByText('Hello')).toHaveLength(1);
      expect(markConversationRead).toHaveBeenCalledWith('tok', 'c1');
    });

    it('attend la réponse à chaque message envoyé coup sur coup', async () => {
      await sendHello();
      const second = { ...msg('m5', 'USER', 'Again'), createdAt: '2026-11-20T10:01:01.000Z' };
      sendMessage.mockResolvedValue(second);
      await write('Again');
      await screen.findByText('Again');
      listMessages.mockResolvedValue({ items: [reply, second, corrected], nextCursor: null });
      await tick(2000);
      await screen.findByText('Hi there');
      expect(screen.getByText(typing)).toBeTruthy();
      expect(markConversationRead).toHaveBeenCalledTimes(1);
      const last = { ...msg('m6', 'AGENT', 'Sure'), createdAt: '2026-11-20T10:01:09.000Z' };
      const secondDone = { ...second, correction: { better: null, whyFr: null } };
      listMessages.mockResolvedValue({
        items: [last, reply, secondDone, corrected],
        nextCursor: null,
      });
      await tick(2000);
      await waitFor(() => expect(screen.queryByText(typing)).toBeNull());
      expect(markConversationRead).toHaveBeenCalledTimes(2);
    });

    it('reprend l’attente à l’ouverture quand une première réponse est déjà là', async () => {
      const now = (ms: number) => new Date(Date.now() - ms).toISOString();
      const first = { ...corrected, createdAt: now(9000) };
      const open = { ...msg('m5', 'USER', 'Again'), createdAt: now(8000) };
      const early = { ...reply, createdAt: now(1000) };
      listMessages.mockResolvedValue({ items: [early, open, first], nextCursor: null });
      render(<ConversationScreen agentSlug="jade" />);
      expect(await screen.findByText(typing)).toBeTruthy();
    });

    it('laisse la réponse non lue si l’appli est en arrière-plan, jusqu’au retour', async () => {
      await sendHello();
      appVisibility('hidden');
      listMessages.mockResolvedValue({ items: [reply, corrected], nextCursor: null });
      await tick(2000);
      await screen.findByText('Hi there');
      expect(markConversationRead).not.toHaveBeenCalled();
      appVisibility('visible');
      expect(markConversationRead).toHaveBeenCalledWith('tok', 'c1');
    });

    it('laisse la réponse non lue si on a quitté la conversation avant de la recevoir', async () => {
      await sendHello();
      let arrive: (page: unknown) => void = () => undefined;
      listMessages.mockReturnValue(new Promise((resolve) => (arrive = resolve)));
      await tick(2000);
      cleanup();
      await act(async () => arrive({ items: [reply, corrected], nextCursor: null }));
      expect(markConversationRead).not.toHaveBeenCalled();
    });

    it('continue de relire tant que le contact n’a pas répondu', async () => {
      await sendHello();
      listMessages.mockResolvedValue({ items: [sent], nextCursor: null });
      await tick(6000);
      expect(listMessages).toHaveBeenCalledTimes(3);
      expect(screen.getByText(typing)).toBeTruthy();
    });

    it('s’arrête au bout de 60 s sans réponse', async () => {
      await sendHello();
      listMessages.mockResolvedValue({ items: [sent], nextCursor: null });
      // Un tour à la fois : React se rend entre deux tours et retire l'intervalle après le 30e appel.
      for (let i = 0; i < 35; i += 1) await tick(2000);
      expect(listMessages).toHaveBeenCalledTimes(30);
      expect(screen.queryByText(typing)).toBeNull();
    });

    it('réessaie au tour suivant quand une relecture échoue', async () => {
      await sendHello();
      listMessages
        .mockRejectedValueOnce(new Error('réseau'))
        .mockResolvedValue({ items: [reply, sent], nextCursor: null });
      await tick(4000);
      await waitFor(() => expect(screen.getByText('Hi there')).toBeTruthy());
      expect(listMessages).toHaveBeenCalledTimes(2);
    });

    it('n’attend rien quand le dernier message vient du contact', async () => {
      render(<ConversationScreen agentSlug="jade" />);
      await screen.findByText('Second');
      expect(screen.queryByText(typing)).toBeNull();
    });

    it('reprend l’attente à l’ouverture si le dernier message est tout récent et sans réponse', async () => {
      const fresh = { ...msg('m9', 'USER', 'Just sent'), createdAt: new Date().toISOString() };
      listMessages.mockResolvedValue({ items: [fresh], nextCursor: null });
      render(<ConversationScreen agentSlug="jade" />);
      expect(await screen.findByText(typing)).toBeTruthy();
    });

    it('n’attend pas non plus un message ancien resté sans réponse', async () => {
      listMessages.mockResolvedValue({ items: [sent], nextCursor: null });
      render(<ConversationScreen agentSlug="jade" />);
      await screen.findByText('Hello');
      expect(screen.queryByText(typing)).toBeNull();
    });
  });
});

describe('ConversationScreen depuis la recherche', () => {
  const older = (n: number) => msg(`o${n}`, 'AGENT', `Old ${n}`);

  it('remonte les pages jusqu’au message, le montre entouré et s’y place', async () => {
    listMessages
      .mockResolvedValueOnce({ items: [msg('m9', 'AGENT', 'Latest')], nextCursor: 'p1' })
      .mockResolvedValueOnce({ items: [older(2)], nextCursor: 'p2' })
      .mockResolvedValueOnce({ items: [older(1)], nextCursor: null });
    render(<ConversationScreen agentSlug="jade" focusMessageId="o1" />);
    await screen.findByText('Old 1');
    expect(listMessages).toHaveBeenCalledTimes(3);
    const target = document.getElementById('message-o1');
    await waitFor(() =>
      expect(target?.querySelector('p')?.parentElement?.className).toContain('ring-2'),
    );
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'center' });
    expect(scrollIntoView).not.toHaveBeenCalledWith({ block: 'end' });
    expect(screen.queryByText(fr.conversation.messageNotFound)).toBeNull();
  });

  it('retire l’entourage au bout de quelques secondes', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      render(<ConversationScreen agentSlug="jade" focusMessageId="m1" />);
      await screen.findByText('First');
      const bubble = document.getElementById('message-m1')?.querySelector('p')?.parentElement;
      await waitFor(() => expect(bubble?.className).toContain('ring-2'));
      await act(() => vi.advanceTimersByTimeAsync(3100));
      expect(bubble?.className).not.toContain('ring-2');
    } finally {
      vi.useRealTimers();
    }
  });

  it('ramène en bas quand un nouveau message arrive après avoir retrouvé le message', async () => {
    listMessages.mockResolvedValue({ items: [msg('m1', 'USER', 'First')], nextCursor: null });
    sendMessage.mockResolvedValue(msg('m3', 'USER', 'New one'));
    render(<ConversationScreen agentSlug="jade" focusMessageId="m1" />);
    await screen.findByText('First');
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalledWith({ block: 'center' }));
    scrollIntoView.mockClear();
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'New one' } });
    fireEvent.click(screen.getByRole('button', { name: fr.conversation.send }));
    await screen.findByText('New one');
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalledWith({ block: 'end' }));
  });

  it('le dit et reste en bas quand le message est introuvable', async () => {
    render(<ConversationScreen agentSlug="jade" focusMessageId="inconnu" />);
    expect((await screen.findByRole('status')).textContent).toBe(fr.conversation.messageNotFound);
    expect(listMessages).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalledWith({ block: 'end' }));
  });

  it('s’arrête après 20 pages sans le trouver', async () => {
    let n = 0;
    listMessages.mockImplementation(async () => ({ items: [older(n++)], nextCursor: 'next' }));
    render(<ConversationScreen agentSlug="jade" focusMessageId="inconnu" />);
    expect((await screen.findByRole('status', {}, { timeout: 10_000 })).textContent).toBe(
      fr.conversation.messageNotFound,
    );
    expect(listMessages).toHaveBeenCalledTimes(21);
  }, 15_000);

  it('s’arrête quand une page plus ancienne ne se charge pas', async () => {
    listMessages
      .mockResolvedValueOnce({ items: [msg('m9', 'AGENT', 'Latest')], nextCursor: 'p1' })
      .mockRejectedValueOnce(new Error('réseau'));
    render(<ConversationScreen agentSlug="jade" focusMessageId="o1" />);
    expect((await screen.findByText(fr.conversation.messageNotFound)).tagName).toBe('P');
    expect(listMessages).toHaveBeenCalledTimes(2);
  });

  it('sans message demandé, ne remonte pas l’historique', async () => {
    listMessages.mockResolvedValue({ items: [msg('m1', 'USER', 'First')], nextCursor: 'p1' });
    render(<ConversationScreen agentSlug="jade" />);
    await screen.findByText('First');
    expect(listMessages).toHaveBeenCalledTimes(1);
  });
});
