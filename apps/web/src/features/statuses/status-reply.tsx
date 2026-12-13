import { STICKERS } from '@newstart/shared';
import { useEffect, useRef, useState } from 'react';
import { ensureSession } from '../../shared/auth/session';
import { Composer } from '../../shared/composer/composer';
import { useKeyboardInset } from '../../shared/composer/use-keyboard-inset';
import { usePhotoConsent } from '../../shared/composer/use-photo-consent';
import { useVoiceAvailability } from '../../shared/composer/use-voice-availability';
import fr from '../../shared/i18n/fr.json';
import { useVoiceConsent } from '../../shared/voice-consent/use-voice-consent';
import { replyToStatus, StatusesError, type StatusReplyContent } from './statuses-api';

const t = fr.statuses;
/** Temps d'affichage de « Réponse envoyée ». */
const SENT_MS = 2500;

type Failed = { content: StatusReplyContent; clientId: string };

/**
 * La barre de la discussion sous un statut : texte, émojis, stickers, photo et vocal, sans quitter le
 * statut, comme sur WhatsApp.
 */
export function StatusReply({
  postId,
  agent,
}: Readonly<{ postId: string; agent: { slug: string; name: string } }>) {
  const [sent, setSent] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [failed, setFailed] = useState<Failed | null>(null);
  // Change à chaque envoi : la barre repart de zéro, panneau des stickers fermé.
  const [round, setRound] = useState(0);
  const token = useRef('');
  const [ready, setReady] = useState(false);
  const voiceTexts = fr.conversation.voiceConsent;
  const consent = useVoiceConsent(() => token.current, {
    ...voiceTexts,
    body: voiceTexts.body.replace('{name}', agent.name),
  });
  const photoConsent = usePhotoConsent(() => token.current);
  const { blocked: micBlocked, refresh: refreshMic } = useVoiceAvailability(token, ready);
  useKeyboardInset();

  useEffect(() => {
    void ensureSession().then((session) => {
      if (!session) return;
      token.current = session.accessToken;
      setReady(true);
    });
  }, []);

  useEffect(() => {
    if (!sent) return;
    const timer = setTimeout(() => setSent(false), SENT_MS);
    return () => clearTimeout(timer);
  }, [sent]);

  // Le même identifiant au nouvel essai : le message ne part pas deux fois.
  const deliver = async (content: StatusReplyContent, clientId: string = crypto.randomUUID()) => {
    // Comme sur WhatsApp : l'envoi ferme le clavier et rend le statut visible.
    (document.activeElement as HTMLElement | null)?.blur();
    setRound((n) => n + 1);
    setSent(false);
    setProblem(null);
    setFailed(null);
    try {
      const session = await ensureSession();
      if (!session) throw new StatusesError(401);
      token.current = session.accessToken;
      if ('photo' in content) await photoConsent.ask();
      await replyToStatus(session.accessToken, agent.slug, postId, clientId, content);
      setSent(true);
    } catch (e) {
      const { status, code } = e as { status?: number; code?: string };
      if (code === 'VOICE_CONSENT_REQUIRED') consent.forget();
      const limited = status === 429 && code !== 'RATE_LIMITED';
      const c = fr.conversation;
      const limit =
        'voice' in content ? c.voiceLimit : 'photo' in content ? c.photoLimit : c.limitReached;
      setProblem(limited ? limit.replace('{name}', agent.name) : t.replyFailed);
      // La barre s'est vidée à l'envoi : on garde le contenu pour un nouvel essai.
      if (!limited) setFailed({ content, clientId });
    } finally {
      if ('voice' in content) void refreshMic();
    }
  };

  return (
    // Ni le balayage qui ferme le statut ni les flèches ne doivent agir depuis la barre.
    <div
      className="mb-[var(--kb,0px)] text-text"
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.key.startsWith('Arrow') && e.stopPropagation()}
    >
      {sent && (
        <p role="status" className="pb-2 text-center text-sm text-white">
          {t.replySent}
        </p>
      )}
      {problem && (
        <div className="flex items-center justify-center gap-3 px-4 pb-2 text-sm text-white">
          <p role="alert">{problem}</p>
          {failed && (
            <button
              type="button"
              onClick={() => void deliver(failed.content, failed.clientId)}
              className="min-h-11 font-semibold underline focus-visible:outline-2 focus-visible:outline-white"
            >
              {t.retry}
            </button>
          )}
        </div>
      )}
      <Composer
        key={round}
        label={t.reply.replace('{name}', agent.name)}
        onSend={(text) => void deliver({ text })}
        onSendSticker={(id) => {
          const sticker = STICKERS.find((x) => x.id === id);
          if (sticker) void deliver({ text: sticker.text, sticker: sticker.id });
        }}
        onSendPhoto={(photo) => void deliver({ photo })}
        onSendVoice={(voice, seconds) => void deliver({ voice, seconds })}
        onMicRequest={consent.ensure}
        micBlocked={micBlocked}
      />
      {consent.dialog}
      {photoConsent.dialog}
    </div>
  );
}
